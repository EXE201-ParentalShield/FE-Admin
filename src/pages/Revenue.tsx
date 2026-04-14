import { AdminLayout } from "@/components/layout/AdminLayout";
import { TrendingUp, DollarSign, ChevronDown, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState, useRef, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { paymentService, type Payment } from "@/services/paymentService";
import { userService } from "@/services/userService";
import * as XLSX from "xlsx";

type PlanStat = {
  key: string;
  label: string;
  emoji: string;
  color: string;
  bgColor: string;
  borderColor: string;
  revenue: number;
  count: number;
};

const PLAN_META: Record<string, { label: string; emoji: string; color: string; bgColor: string; borderColor: string }> = {
  daily:   { label: "Gói Ngày",  emoji: "⚡", color: "text-orange-600",  bgColor: "bg-orange-50",  borderColor: "border-orange-300"  },
  weekly:  { label: "Gói Tuần",  emoji: "🔷", color: "text-blue-600",    bgColor: "bg-blue-50",    borderColor: "border-blue-300"    },
  monthly: { label: "Gói Tháng", emoji: "💎", color: "text-emerald-600", bgColor: "bg-emerald-50", borderColor: "border-emerald-300" },
  other:   { label: "Khác",      emoji: "🔘", color: "text-slate-600",   bgColor: "bg-slate-50",   borderColor: "border-slate-300"   },
};

const PLAN_FILTERS = [
  { val: "all",     label: "Tất cả gói",  dot: null              },
  { val: "daily",   label: "Gói Ngày",    dot: "bg-orange-400"   },
  { val: "weekly",  label: "Gói Tuần",    dot: "bg-blue-400"     },
  { val: "monthly", label: "Gói Tháng",   dot: "bg-emerald-500"  },
];

const SUPPORTED_PLAN_KEYS = new Set(["daily", "weekly", "monthly"]);

// Reusable dropdown component
function Dropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { val: string; label: string; dot?: string | null }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.val === value) ?? options[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all duration-150",
          "bg-background border-border text-foreground hover:bg-muted",
          open && "bg-muted border-border"
        )}
      >
        {selected.dot && <span className={cn("w-2 h-2 rounded-full flex-shrink-0", selected.dot)} />}
        <span>{selected.label}</span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 z-50 min-w-[160px] bg-popover border border-border rounded-xl shadow-lg py-1 animate-in fade-in-0 zoom-in-95">
          {options.map(({ val, label, dot }) => (
            <button
              key={val}
              onClick={() => { onChange(val); setOpen(false); }}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors",
                "hover:bg-muted text-foreground",
                value === val && "font-medium"
              )}
            >
              {dot ? (
                <span className={cn("w-2 h-2 rounded-full flex-shrink-0", dot)} />
              ) : (
                <span className="w-2 h-2 flex-shrink-0" />
              )}
              <span className="flex-1">{label}</span>
              {value === val && <Check className="h-3.5 w-3.5 text-primary flex-shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const Revenue = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [userMap, setUserMap] = useState<Record<number, { name: string; email: string }>>({});
  const [planStats, setPlanStats] = useState<PlanStat[]>([]);
  const [planFilter, setPlanFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fmt = (n: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

  const getAmount = (p: Payment): number => {
    const n = Number(p.amount ?? p.totalAmount ?? p.price ?? 0);
    return Number.isFinite(n) ? n : 0;
  };

  const getPlanKey = (p: Payment): string => {
    const raw = ((p.description ?? "") + " " + (p.plan ?? "")).toLowerCase();
    if (raw.includes("ngày") || raw.includes("ngay") || raw.includes("day") || raw.includes("daily")) return "daily";
    if (raw.includes("tuần") || raw.includes("tuan") || raw.includes("week")) return "weekly";
    if (raw.includes("tháng") || raw.includes("thang") || raw.includes("month")) return "monthly";
    return "other";
  };

  const getValidTransactionCode = (p: Payment): string | null => {
    const candidates = [p.providerTxnRef, p.providerTransactionNo, p.orderId]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    for (const code of candidates) {
      if (/^\d{13}$/.test(code)) return code;
    }

    return null;
  };

  const formatDateTime = (value?: string): string => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("vi-VN");
  };

  const handleExportExcel = () => {
    try {
      const rows = filteredPayments.map((p) => {
        const buyer = typeof p.userId === "number" ? userMap[p.userId] : undefined;
        const transactionCode = getValidTransactionCode(p) ?? "";
        const amount = getAmount(p);
        const details = [
          p.orderId ? `OrderId: ${p.orderId}` : null,
          p.description ? `Mo ta: ${p.description}` : null,
          Number.isFinite(amount) ? `So tien: ${amount}` : null,
        ].filter(Boolean).join(" | ");

        return {
          "Kênh thanh toán": p.provider ?? "",
          "Ngày tạo": formatDateTime(p.createdAt),
          "Ngày thanh toán": formatDateTime(p.paidAt ?? p.createdAt),
          "Mô tả đơn hàng": p.description ?? "",
          "Số tài khoản": "",
          "Tên tài khoản": buyer?.name ?? "",
          "Email người mua": buyer?.email ?? "",
          "Tên người mua": buyer?.name ?? "",
          "Mã đơn hàng": transactionCode,
          "Trạng thái đơn hàng": p.status ?? "",
          "Chi tiết đơn hàng": details,
        };
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Revenue");
      const stamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `revenue-history-${stamp}.xlsx`);
      toast({ title: "Export thành công", description: `Đã xuất ${rows.length} giao dịch.` });
    } catch {
      toast({ title: "Export thất bại", description: "Không thể tạo file Excel.", variant: "destructive" });
    }
  };

  const fetchAll = useCallback(async (opts?: { showLoading?: boolean; showErrorToast?: boolean }) => {
    const showLoading = opts?.showLoading ?? true;
    const showErrorToast = opts?.showErrorToast ?? true;

    if (showLoading) setLoading(true);
    try {
      const list = await paymentService.getPayments();
      const success = list.filter((p) => (p.status ?? "").toLowerCase() === "success");
      const successWithValidCode = success.filter((p) => !!getValidTransactionCode(p));
      const successSupportedPlans = successWithValidCode.filter((p) => SUPPORTED_PLAN_KEYS.has(getPlanKey(p)));
      const total = successSupportedPlans.reduce((sum, p) => sum + getAmount(p), 0);
      setTotalRevenue(total);

      const map: Record<string, PlanStat> = {
        daily:   { key: "daily",   ...PLAN_META.daily,   revenue: 0, count: 0 },
        weekly:  { key: "weekly",  ...PLAN_META.weekly,  revenue: 0, count: 0 },
        monthly: { key: "monthly", ...PLAN_META.monthly, revenue: 0, count: 0 },
      };
      for (const p of successSupportedPlans) {
        const k = getPlanKey(p);
        const bucket = map[k];
        if (!bucket) continue;
        bucket.revenue += getAmount(p);
        bucket.count += 1;
      }
      setPlanStats(Object.values(map));

      const recent = [...successSupportedPlans]
        .sort((a, b) => new Date(b.paidAt ?? b.createdAt ?? 0).getTime() - new Date(a.paidAt ?? a.createdAt ?? 0).getTime())
        ;
      setRecentPayments(recent);

      const ids = Array.from(new Set(recent.map((p) => p.userId).filter((id): id is number => typeof id === "number")));
      if (ids.length > 0) {
      try {
          const users = await Promise.all(ids.map((id) => userService.getUserById(id)));
          const m: Record<number, { name: string; email: string }> = {};
          for (const u of users) {
            m[u.userId] = {
              name: (u.fullName || u.username || `User #${u.userId}`).trim(),
              email: (u.email ?? "").trim(),
            };
          }
          setUserMap(m);
        } catch {
          setUserMap({});
        }
      } else {
        setUserMap({});
      }
    } catch {
      if (showErrorToast) {
        toast({ title: "Lỗi tải doanh thu", description: "Không thể tải dữ liệu thanh toán.", variant: "destructive" });
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [toast]);

  useEffect(() => {
    fetchAll({ showLoading: true, showErrorToast: true });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchAll({ showLoading: false, showErrorToast: false });
      }
    }, 15000);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchAll({ showLoading: false, showErrorToast: false });
      }
    };

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
    };
  }, [fetchAll]);

  const monthOptions = [
    { val: "all", label: "Tất cả tháng", dot: null },
    ...Array.from(
      new Set(
        recentPayments.map((p) => {
          const d = new Date(p.paidAt ?? p.createdAt ?? "");
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        })
      )
    )
      .sort()
      .reverse()
      .map((id) => {
        const [y, m] = id.split("-");
        return { val: id, label: `Tháng ${m}/${y}`, dot: null };
      }),
  ];

  const filteredPayments = recentPayments.filter((p) => {
    const k = getPlanKey(p);
    if (planFilter !== "all" && k !== planFilter) return false;
    if (monthFilter !== "all") {
      const d = new Date(p.paidAt ?? p.createdAt ?? "");
      const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (id !== monthFilter) return false;
    }
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const paginatedPayments = filteredPayments.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  useEffect(() => { setPage(1); }, [planFilter, monthFilter]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [filteredPayments.length, totalPages]);

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Phân tích Doanh thu</h1>
          <p className="text-muted-foreground mt-2">Theo dõi doanh thu và xu hướng tăng trưởng</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-foreground">Tổng doanh thu (thực tế)</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{loading ? "Đang tải…" : fmt(totalRevenue)}</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-gradient-to-br from-secondary to-emerald-600 text-white p-6 rounded-xl shadow-lg">
            <DollarSign className="h-8 w-8 mb-3 opacity-80" />
            <p className="text-sm opacity-90 mb-1">Tổng doanh thu (thực tế)</p>
            <p className="text-3xl font-bold">{loading ? "Đang tải…" : fmt(totalRevenue)}</p>
            <p className="text-sm mt-2 opacity-90 flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Theo dữ liệu giao dịch thành công
            </p>
          </div>
          {["daily", "weekly", "monthly"].map((k) => {
            const s = planStats.find((p) => p.key === k);
            if (!s) return (
              <div key={k} className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            );
            return (
              <div key={k} className={cn("bg-card p-6 rounded-xl shadow-sm border", s.borderColor)}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl">{s.emoji}</span>
                  <span className={cn("text-xs font-medium px-2 py-1 rounded-full border", s.bgColor, s.color, s.borderColor)}>
                    {s.label}
                  </span>
                </div>
                <p className={cn("text-sm font-medium mb-1", s.color)}>Doanh thu {s.label}</p>
                <p className={cn("text-2xl font-bold", s.color)}>{fmt(s.revenue)}</p>
                <p className="text-xs text-muted-foreground mt-2">{s.count} giao dịch</p>
              </div>
            );
          })}
        </div>

        {/* Transaction history */}
        <div className="w-full bg-card p-6 rounded-xl shadow-sm border border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-foreground">Lịch sử doanh thu</h2>

            <div className="flex items-center gap-3">
              <Dropdown value={planFilter} onChange={setPlanFilter} options={PLAN_FILTERS} />
              <Dropdown value={monthFilter} onChange={setMonthFilter} options={monthOptions} />
              <button
                onClick={() => fetchAll({ showLoading: true, showErrorToast: true })}
                disabled={loading}
                className={cn(
                  "px-3 py-2 rounded-lg border text-sm transition flex items-center gap-2",
                  loading
                    ? "border-input text-muted-foreground opacity-60"
                    : "border-input text-foreground hover:bg-muted"
                )}
              >
                <RotateCcw className={cn("h-4 w-4", loading && "animate-spin")} />
                Làm mới
              </button>
              <button
                onClick={handleExportExcel}
                disabled={loading || filteredPayments.length === 0}
                className={cn(
                  "px-3 py-2 rounded-lg border text-sm transition",
                  loading || filteredPayments.length === 0
                    ? "border-input text-muted-foreground opacity-60"
                    : "border-input text-foreground hover:bg-muted"
                )}
              >
                Export Excel
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-sm">
                <colgroup>
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "22%" }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="py-2 pl-0 pr-2 font-medium">Mã GD</th>
                    <th className="py-2 px-2 font-medium">User</th>
                    <th className="py-2 px-2 font-medium">Gói</th>
                    <th className="py-2 px-2 font-medium">Provider</th>
                    <th className="py-2 px-2 font-medium text-right">Số tiền</th>
                    <th className="py-2 pl-2 pr-0 font-medium text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPayments.map((p) => {
                      const rawKey = getPlanKey(p);
                      const meta = PLAN_META[rawKey] ?? PLAN_META.other;
                      const userName = p.userId && userMap[p.userId] ? userMap[p.userId].name : `User #${p.userId ?? "-"}`;
                      const transactionCode = getValidTransactionCode(p) ?? "-";
                      return (
                        <tr key={p.paymentId} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                          <td className="py-2 pl-0 pr-2 font-mono text-xs text-muted-foreground">
                            <span className="block truncate" title={transactionCode}>{transactionCode}</span>
                          </td>
                          <td className="py-2 px-2">
                            <span className="block truncate" title={userName}>{userName}</span>
                          </td>
                          <td className="py-2 px-2">
                            <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", meta.bgColor, meta.color, meta.borderColor)}>
                              {meta.emoji} {meta.label}
                            </span>
                          </td>
                          <td className="py-2 px-2">
                            <span className="block truncate" title={p.provider ?? ""}>{p.provider}</span>
                          </td>
                          <td className="py-2 px-2 text-right font-semibold">{fmt(getAmount(p))}</td>
                          <td className="py-2 pl-2 pr-0 text-xs text-muted-foreground text-right whitespace-nowrap">
                            <span className="block text-right" title={new Date(p.paidAt ?? p.createdAt ?? "").toLocaleString("vi-VN")}>
                              {new Date(p.paidAt ?? p.createdAt ?? "").toLocaleString("vi-VN")}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
          {!loading && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Hiển thị {paginatedPayments.length} / {filteredPayments.length} giao dịch
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className={cn("px-3 py-1.5 border rounded-lg text-sm transition",
                    page === 1 ? "border-input text-muted-foreground opacity-60" : "border-input hover:bg-muted text-foreground"
                  )}
                >
                  &lt;
                </button>
                <span className="text-sm font-medium text-foreground min-w-[72px] text-center">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className={cn("px-3 py-1.5 border rounded-lg text-sm transition",
                    page === totalPages ? "border-input text-muted-foreground opacity-60" : "border-input hover:bg-muted text-foreground"
                  )}
                >
                  &gt;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default Revenue;
