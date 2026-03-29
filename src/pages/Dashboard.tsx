import { AdminLayout } from "@/components/layout/AdminLayout";
import { Users, Smartphone, DollarSign, TrendingUp, Award, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { paymentService, type Payment } from "@/services/paymentService";
import { userService } from "@/services/userService";
import { deviceService } from "@/services/deviceService";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PlanStat {
  label: string;
  revenue: number;
  count: number;
  color: string;
  bgColor: string;
  borderColor: string;
  emoji: string;
}

// ─── Plan classifier ──────────────────────────────────────────────────────────
// Thứ tự ưu tiên: tuần trước tháng (tránh "tháng" match vào "tuần")
function getPlanKey(p: Payment): string {
  const raw = ((p.description ?? "") + " " + (p.plan ?? "")).toLowerCase();

  if (raw.includes("ngày") || raw.includes("ngay") || raw.includes("day") || raw.includes("daily"))
    return "daily";
  if (raw.includes("tuần") || raw.includes("tuan") || raw.includes("week"))
    return "weekly";
  if (raw.includes("tháng") || raw.includes("thang") || raw.includes("month"))
    return "monthly";
  return "other";
}

const PLAN_META: Record<string, Omit<PlanStat, "revenue" | "count">> = {
  daily:   { label: "Gói Ngày",  emoji: "⚡", color: "text-orange-600",  bgColor: "bg-orange-50",  borderColor: "border-orange-300"  },
  weekly:  { label: "Gói Tuần",  emoji: "🔷", color: "text-blue-600",    bgColor: "bg-blue-50",    borderColor: "border-blue-300"    },
  monthly: { label: "Gói Tháng", emoji: "💎", color: "text-emerald-600", bgColor: "bg-emerald-50", borderColor: "border-emerald-300" },
  other:   { label: "Khác",      emoji: "🔘", color: "text-slate-600",   bgColor: "bg-slate-50",   borderColor: "border-slate-300"   },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const getAmount = (p: Payment): number => {
  const n = Number(p.amount ?? p.totalAmount ?? p.price ?? 0);
  return Number.isFinite(n) ? n : 0;
};

// ─── StatCard ─────────────────────────────────────────────────────────────────
const StatCard = ({
  icon: Icon, title, value, change, color,
}: {
  icon: LucideIcon; title: string; value: string | number; change?: string; color: string;
}) => (
  <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
    <div className="flex items-center justify-between mb-4">
      <div className={cn("p-3 rounded-lg", color)}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      {change && (
        <span className="text-sm font-medium text-secondary flex items-center gap-1">
          <TrendingUp className="h-4 w-4" />
          {change}
        </span>
      )}
    </div>
    <h3 className="text-muted-foreground text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
  </div>
);

// ─── Dashboard ────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { toast } = useToast();

  const activeSubscriptions = 680;
  const [usersCount, setUsersCount]         = useState(0);
  const [parentCount, setParentCount]       = useState(0);
  const [childrenCount, setChildrenCount]   = useState(0);
  const [devicesCount, setDevicesCount]     = useState(0);

  const [loading, setLoading]           = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [planStats, setPlanStats]       = useState<PlanStat[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [topPlan, setTopPlan] = useState<PlanStat | null>(null);
  const [totalSuccessCount, setTotalSuccessCount] = useState(0);

  useEffect(() => {
    const fetchPayments = async () => {
      setLoading(true);
      try {
        const list = await paymentService.getPayments();

        // ✅ Chỉ tính giao dịch Success
        const success = list.filter(
          (p) => (p.status ?? "").toLowerCase() === "success"
        );

        // ✅ Gom nhóm theo gói từ description
        const map: Record<string, PlanStat> = {};
        for (const key of Object.keys(PLAN_META)) {
          map[key] = { ...PLAN_META[key], revenue: 0, count: 0 };
        }

        for (const p of success) {
          const key    = getPlanKey(p);
          const bucket = map[key] ?? map["other"];
          bucket.revenue += getAmount(p);
          bucket.count   += 1;
        }

        const sorted = Object.values(map)
          .filter((s) => s.count > 0)
          .sort((a, b) => b.revenue - a.revenue);

        // ✅ Tổng doanh thu từ API thực tế
        const total = success.reduce((sum, p) => sum + getAmount(p), 0);
        const topByCount = Object.values(map)
          .filter((s) => s.count > 0)
          .sort((a, b) => b.count - a.count)[0] ?? null;

        setTotalRevenue(total);
        setPlanStats(sorted);
        setTopPlan(topByCount);
        setTotalSuccessCount(success.length);
        setRecentPayments(
          [...success]
            .sort(
              (a, b) =>
                new Date(b.paidAt ?? b.createdAt ?? 0).getTime() -
                new Date(a.paidAt ?? a.createdAt ?? 0).getTime()
            )
            .slice(0, 10)
        );

        // ── Users & Devices counts ────────────────────────────────────────────
        try {
          const [parents, children, devices] = await Promise.all([
            userService.getUsers({ role: "Parent" }),
            userService.getUsers({ role: "Child" }),
            deviceService.getDevices(),
          ]);
          setParentCount(parents.length);
          setChildrenCount(children.length);
          setUsersCount(parents.length + children.length);
          setDevicesCount(devices.length);
        } catch {
          toast({
            title: "Lỗi tải thống kê",
            description: "Không thể tải tổng số user hoặc thiết bị.",
            variant: "destructive",
          });
        }
      } catch {
        toast({
          title: "Lỗi tải doanh thu",
          description: "Không thể tải dữ liệu thanh toán.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, [toast]);

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard Admin</h1>
          <p className="text-muted-foreground mt-2">Tổng quan hệ thống Parental Shield</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon={Users}      title="Tổng số User"           value={usersCount.toLocaleString()}               change="+12%" color="bg-primary"    />
          <StatCard icon={Smartphone} title="Thiết bị kết nối"       value={devicesCount.toLocaleString()}             change="+8%"  color="bg-purple-500" />
          <StatCard
            icon={DollarSign}
            title="Tổng doanh thu (thực tế)"
            value={loading ? "Đang tải…" : fmt(totalRevenue)}
            change="+15%"
            color="bg-secondary"
          />
          <StatCard icon={Award}      title="Subscription hoạt động" value={activeSubscriptions.toLocaleString()}       change="+6%"  color="bg-orange-500" />
        </div>

        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-4">Gói nâng cấp được sử dụng nhiều nhất</h2>
          {loading ? (
            <div className="h-16 bg-muted rounded-lg animate-pulse" />
          ) : topPlan ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>{topPlan.emoji}</span>
                  <span className="font-semibold text-foreground">{topPlan.label}</span>
                  <span className={cn("px-2 py-0.5 text-xs rounded-full border font-medium", topPlan.bgColor, topPlan.color, topPlan.borderColor)}>
                    Gói phổ biến nhất ⭐
                  </span>
                </div>
                <span className="text-sm text-muted-foreground">{topPlan.count} giao dịch</span>
              </div>
              <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn("absolute h-full rounded-full transition-all duration-700", topPlan.color.replace("text-", "bg-"))}
                  style={{ width: `${totalSuccessCount > 0 ? (topPlan.count / totalSuccessCount) * 100 : 0}%` }}
                />
              </div>
              <div className="flex justify-between mt-1 text-sm">
                <span className="text-muted-foreground">
                  {totalSuccessCount > 0 ? ((topPlan.count / totalSuccessCount) * 100).toFixed(1) : "0.0"}% tổng giao dịch
                </span>
                <span className={cn("font-semibold", topPlan.color)}>{fmt(topPlan.revenue)}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có dữ liệu giao dịch thành công</p>
          )}
        </div>

        {/* Revenue by Plan */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Left: bar breakdown */}
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border h-fit">
            <h2 className="text-xl font-bold text-foreground mb-6">Doanh thu từng gói</h2>

            {loading && (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}
              </div>
            )}

            {!loading && planStats.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Chưa có giao dịch thành công nào
              </p>
            )}

            {!loading && planStats.length > 0 && (
              <div className="space-y-4">
                {planStats.map((plan, idx) => {
                  const pct = totalRevenue > 0 ? (plan.revenue / totalRevenue) * 100 : 0;
                  return (
                    <div key={plan.label}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span>{plan.emoji}</span>
                          <span className="font-semibold text-sm text-foreground">{plan.label}</span>
                          {idx === 0 && (
                            <span className={cn("px-2 py-0.5 text-xs rounded-full border font-medium", plan.bgColor, plan.color, plan.borderColor)}>
                              Cao nhất ⭐
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-muted-foreground">{plan.count} GD</span>
                      </div>

                      <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                        <div
                          className={cn("absolute h-full rounded-full transition-all duration-700", plan.color.replace("text-", "bg-"))}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex justify-between mt-1 text-xs">
                        <span className="text-muted-foreground">{pct.toFixed(1)}% tổng</span>
                        <span className={cn("font-semibold", plan.color)}>{fmt(plan.revenue)}</span>
                      </div>
                    </div>
                  );
                })}

                <div className="pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Tổng cộng</span>
                  <span className="text-lg font-bold text-foreground">{fmt(totalRevenue)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: detail cards */}
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <h2 className="text-xl font-bold text-foreground mb-6">Phân tích doanh thu</h2>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {planStats.map((plan) => {
                  const pct = totalRevenue > 0 ? (plan.revenue / totalRevenue) * 100 : 0;
                  return (
                    <div key={plan.label} className={cn("p-4 rounded-lg border-2", plan.bgColor, plan.borderColor)}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={cn("text-sm font-medium", plan.color)}>
                          {plan.emoji} {plan.label}
                        </span>
                        <span className={cn("text-xs font-bold", plan.color)}>{pct.toFixed(1)}%</span>
                      </div>
                      <p className={cn("text-2xl font-bold", plan.color)}>{fmt(plan.revenue)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{plan.count} giao dịch thành công</p>
                    </div>
                  );
                })}

                <div className="pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Tổng doanh thu</span>
                  <span className="text-xl font-bold text-foreground">{fmt(totalRevenue)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* User Distribution */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Phân bố người dùng</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-gradient-to-br from-primary/20 to-primary/10 rounded-lg border border-primary/20">
              <Users className="h-8 w-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-primary font-medium">Phụ huynh</p>
              <p className="text-3xl font-bold text-foreground mt-1">{parentCount}</p>
              <p className="text-xs text-muted-foreground mt-1">100% tổng users</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg border border-pink-200">
              <Users className="h-8 w-8 text-pink-600 mx-auto mb-2" />
              <p className="text-sm text-pink-700 font-medium">Trẻ em được quản lý</p>
              <p className="text-3xl font-bold text-pink-900 mt-1">{childrenCount}</p>
              <p className="text-xs text-pink-600 mt-1">Trung bình 1.8 trẻ/phụ huynh</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <Smartphone className="h-8 w-8 text-purple-600 mx-auto mb-2" />
              <p className="text-sm text-purple-700 font-medium">Thiết bị</p>
              <p className="text-3xl font-bold text-purple-900 mt-1">{devicesCount}</p>
              <p className="text-xs text-purple-600 mt-1">Trung bình 3.4 thiết bị/gia đình</p>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        {!loading && recentPayments.length > 0 && (
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <h2 className="text-xl font-bold text-foreground mb-4">Giao dịch gần đây</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Mã GD</th>
                    <th className="pb-2 pr-4 font-medium">Gói</th>
                    <th className="pb-2 pr-4 font-medium">Provider</th>
                    <th className="pb-2 pr-4 font-medium text-right">Số tiền</th>
                    <th className="pb-2 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((p) => {
                    const key  = getPlanKey(p);
                    const meta = PLAN_META[key] ?? PLAN_META["other"];
                    return (
                      <tr key={p.paymentId} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                        <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">#{p.paymentId}</td>
                        <td className="py-2 pr-4">
                          <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", meta.bgColor, meta.color, meta.borderColor)}>
                            {meta.emoji} {meta.label}
                          </span>
                        </td>
                        <td className="py-2 pr-4">{p.provider}</td>
                        <td className="py-2 pr-4 text-right font-semibold">{fmt(getAmount(p))}</td>
                        <td className="py-2 text-xs text-muted-foreground">
                          {new Date(p.paidAt ?? p.createdAt ?? "").toLocaleString("vi-VN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
