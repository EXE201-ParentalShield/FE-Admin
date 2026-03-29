import { AdminLayout } from "@/components/layout/AdminLayout";
import { TrendingUp, DollarSign, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { paymentService, type Payment } from "@/services/paymentService";
import { userService } from "@/services/userService";

const Revenue = () => {
  // Mock data - aligned with Dashboard and Revenue Sheet
  const revenueData = {
    total: 53954891, // Q1/2026: B2C 14,432,891 + Ads 39,522,000
    growth: 15.2,
    byPlan: {
      b2c: 14432891,     // Total B2C Revenue Q1 (Personal + Family)
      b2b: 0,            // B2B currently 0 
      ads: 39522000,     // Traditional (799k) + In-line (199k) + Pop-up (599k) per month × 3 months
    },
    quarterly: [
      { quarter: "Q1/2026", revenue: 53954891, b2c: 14432891, b2b: 0, ads: 39522000, 
        personal: { monthly: 3899224, quarterly: 3034864, lifetime: 853796 },
        family: { monthly: 2823576, quarterly: 2669912, lifetime: 1151520 }
      },
      { quarter: "Q2/2026", revenue: 56841469, b2c: 17319469, b2b: 0, ads: 39522000,
        personal: { monthly: 4679069, quarterly: 3641837, lifetime: 1024555 },
        family: { monthly: 3388291, quarterly: 3203894, lifetime: 1381824 }
      },
      { quarter: "Q3/2026", revenue: 56841469, b2c: 17319469, b2b: 0, ads: 39522000,
        personal: { monthly: 4679069, quarterly: 3641837, lifetime: 1024555 },
        family: { monthly: 3388291, quarterly: 3203894, lifetime: 1381824 }
      },
      { quarter: "Q4/2026", revenue: 56841469, b2c: 17319469, b2b: 0, ads: 39522000,
        personal: { monthly: 4679069, quarterly: 3641837, lifetime: 1024555 },
        family: { monthly: 3388291, quarterly: 3203894, lifetime: 1381824 }
      },
    ],
  };

  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [userMap, setUserMap] = useState<Record<number, string>>({});
  const [planStats, setPlanStats] = useState<
    Array<{ key: string; label: string; emoji: string; color: string; bgColor: string; borderColor: string; revenue: number; count: number }>
  >([]);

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

  const PLAN_META: Record<string, { label: string; emoji: string; color: string; bgColor: string; borderColor: string }> = {
    daily:   { label: "Gói Ngày",  emoji: "⚡", color: "text-orange-600",  bgColor: "bg-orange-50",  borderColor: "border-orange-300"  },
    weekly:  { label: "Gói Tuần",  emoji: "🔷", color: "text-blue-600",    bgColor: "bg-blue-50",    borderColor: "border-blue-300"    },
    monthly: { label: "Gói Tháng", emoji: "💎", color: "text-emerald-600", bgColor: "bg-emerald-50", borderColor: "border-emerald-300" },
    other:   { label: "Khác",      emoji: "🔘", color: "text-slate-600",   bgColor: "bg-slate-50",   borderColor: "border-slate-300"   },
  };

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const list = await paymentService.getPayments();
        const success = list.filter((p) => (p.status ?? "").toLowerCase() === "success");
        const total = success.reduce((sum, p) => sum + getAmount(p), 0);
        setTotalRevenue(total);
        const map: Record<string, { key: string; label: string; emoji: string; color: string; bgColor: string; borderColor: string; revenue: number; count: number }> = {
          daily:   { key: "daily",   ...PLAN_META.daily,   revenue: 0, count: 0 },
          weekly:  { key: "weekly",  ...PLAN_META.weekly,  revenue: 0, count: 0 },
          monthly: { key: "monthly", ...PLAN_META.monthly, revenue: 0, count: 0 },
          other:   { key: "other",   ...PLAN_META.other,   revenue: 0, count: 0 },
        };
        for (const p of success) {
          const k = getPlanKey(p);
          const bucket = map[k] ?? map.other;
          bucket.revenue += getAmount(p);
          bucket.count += 1;
        }
        setPlanStats(Object.values(map));
        const recent = [...success]
          .sort((a, b) => new Date(b.paidAt ?? b.createdAt ?? 0).getTime() - new Date(a.paidAt ?? a.createdAt ?? 0).getTime())
          .slice(0, 20);
        setRecentPayments(recent);
        const ids = Array.from(new Set(recent.map((p) => p.userId).filter((id): id is number => typeof id === "number")));
        if (ids.length > 0) {
          try {
            const users = await Promise.all(ids.map((id) => userService.getUserById(id)));
            const m: Record<number, string> = {};
            for (const u of users) {
              m[u.userId] = (u.fullName || u.username || `User #${u.userId}`).trim();
            }
            setUserMap(m);
          } catch {
            setUserMap({});
          }
        } else {
          setUserMap({});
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
    fetchAll();
  }, [toast]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const adPartners = [
    { name: "Traditional Banner Advertising", revenue: 799000, type: "8 transactions/month", quarterly: 2397000 },
    { name: "In-line Advertising", revenue: 199000, type: "10 transactions/month", quarterly: 597000 },
    { name: "Pop-up Ads", revenue: 599000, type: "8 transactions/month", quarterly: 1797000 },
  ];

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
              <span className="text-xs font-medium text-secondary bg-secondary/10 px-2 py-1 rounded-full">Realtime</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{loading ? "Đang tải…" : fmt(totalRevenue)}</p>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Dữ liệu từ /api/Payment (Success)
            </p>
          </div>
        </div>

        {/* Summary Cards — doanh thu theo từng gói */}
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
            if (!s) return <div key={k} className="bg-card p-6 rounded-xl shadow-sm border border-border"><div className="h-16 bg-muted rounded animate-pulse" /></div>;
            const bg = s.bgColor; const color = s.color; const border = s.borderColor;
            return (
              <div key={k} className={cn("bg-card p-6 rounded-xl shadow-sm border", border)}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl">{s.emoji}</span>
                  <span className={cn("text-xs font-medium px-2 py-1 rounded-full border", bg, color, border)}>
                    {s.label}
                  </span>
                </div>
                <p className={cn("text-sm font-medium mb-1", color)}>Doanh thu {s.label}</p>
                <p className={cn("text-2xl font-bold", color)}>{fmt(s.revenue)}</p>
                <p className="text-xs text-muted-foreground mt-2">{s.count} giao dịch</p>
              </div>
            );
          })}
        </div>

        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Lịch sử doanh thu</h2>
          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map((i) => <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Mã GD</th>
                    <th className="pb-2 pr-4 font-medium">User</th>
                    <th className="pb-2 pr-4 font-medium">Gói</th>
                    <th className="pb-2 pr-4 font-medium">Provider</th>
                    <th className="pb-2 pr-4 font-medium text-right">Số tiền</th>
                    <th className="pb-2 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((p) => {
                    const rawKey = getPlanKey(p);
                    const meta = PLAN_META[rawKey] ?? PLAN_META.other;
                    const userName = (p.userId && userMap[p.userId]) ? userMap[p.userId] : `User #${p.userId ?? "-"}`;
                    return (
                      <tr key={p.paymentId} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                        <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">#{p.paymentId}</td>
                        <td className="py-2 pr-4">{userName}</td>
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
          )}
        </div>

        {/* Revenue Chart */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Revenue Stream - Dự báo 2026</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-border bg-muted/50">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-foreground">Quý</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-foreground">Tổng doanh thu</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-primary">Premium Personal</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-primary">Premium Family</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-purple-600">B2B</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-secondary">Ads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {revenueData.quarterly.map((item, index) => {
                  const totalPersonal = item.personal.monthly + item.personal.quarterly + item.personal.lifetime;
                  const totalFamily = item.family.monthly + item.family.quarterly + item.family.lifetime;
                  
                  return (
                    <tr key={index} className="hover:bg-muted/50 transition">
                      <td className="py-4 px-4 text-sm font-medium text-foreground">{item.quarter}</td>
                      <td className="py-4 px-4 text-right text-base font-bold text-foreground">{formatCurrency(item.revenue)}</td>
                      <td className="py-4 px-4 text-right text-sm text-primary">{formatCurrency(totalPersonal)}</td>
                      <td className="py-4 px-4 text-right text-sm text-primary">{formatCurrency(totalFamily)}</td>
                      <td className="py-4 px-4 text-right text-sm text-purple-600">{formatCurrency(item.b2b)}</td>
                      <td className="py-4 px-4 text-right text-sm text-secondary">{formatCurrency(item.ads)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/30 font-bold">
                  <td className="py-4 px-4 text-sm text-foreground">Tổng năm 2026</td>
                  <td className="py-4 px-4 text-right text-lg text-foreground">
                    {formatCurrency(revenueData.quarterly[0].revenue + revenueData.quarterly[1].revenue * 3)}
                  </td>
                  <td className="py-4 px-4 text-right text-sm text-primary">
                    {formatCurrency(
                      (revenueData.quarterly[0].personal.monthly + revenueData.quarterly[0].personal.quarterly + revenueData.quarterly[0].personal.lifetime) +
                      (revenueData.quarterly[1].personal.monthly + revenueData.quarterly[1].personal.quarterly + revenueData.quarterly[1].personal.lifetime) * 3
                    )}
                  </td>
                  <td className="py-4 px-4 text-right text-sm text-primary">
                    {formatCurrency(
                      (revenueData.quarterly[0].family.monthly + revenueData.quarterly[0].family.quarterly + revenueData.quarterly[0].family.lifetime) +
                      (revenueData.quarterly[1].family.monthly + revenueData.quarterly[1].family.quarterly + revenueData.quarterly[1].family.lifetime) * 3
                    )}
                  </td>
                  <td className="py-4 px-4 text-right text-sm text-purple-600">{formatCurrency(0)}</td>
                  <td className="py-4 px-4 text-right text-sm text-secondary">{formatCurrency(revenueData.byPlan.ads * 4)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div className="mt-6 pt-6 border-t border-border">
            <h3 className="text-sm font-semibold text-foreground mb-3">Chi tiết Premium Subscription:</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">PERSONAL (29,000đ/tháng):</p>
                <div className="text-xs text-muted-foreground space-y-1 ml-2">
                  <p>• Monthly: {formatCurrency(revenueData.quarterly[1].personal.monthly)}</p>
                  <p>• Quarterly: {formatCurrency(revenueData.quarterly[1].personal.quarterly)}</p>
                  <p>• Lifetime: {formatCurrency(revenueData.quarterly[1].personal.lifetime)}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">FAMILY (49,000đ/tháng):</p>
                <div className="text-xs text-muted-foreground space-y-1 ml-2">
                  <p>• Monthly: {formatCurrency(revenueData.quarterly[1].family.monthly)}</p>
                  <p>• Quarterly: {formatCurrency(revenueData.quarterly[1].family.quarterly)}</p>
                  <p>• Lifetime: {formatCurrency(revenueData.quarterly[1].family.lifetime)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ad Revenue Breakdown */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Doanh thu từ Quảng cáo ⭐ (Doanh thu chính)</h2>
          <div className="space-y-4">
            {adPartners.map((partner, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg hover:bg-muted transition">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center">
                    <Target className="h-6 w-6 text-secondary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{partner.name}</p>
                    <p className="text-sm text-muted-foreground">{partner.type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{formatCurrency(partner.revenue)}/tháng</p>
                  <p className="text-lg font-bold text-secondary">{formatCurrency(partner.quarterly)}/quý</p>
                </div>
              </div>
            ))}
            <div className="pt-4 border-t border-border flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Tổng doanh thu quảng cáo (Q1/2026)</span>
              <span className="text-xl font-bold text-secondary">{formatCurrency(revenueData.byPlan.ads)}</span>
            </div>
          </div>
        </div>

        {/* Revenue Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <h2 className="text-xl font-bold text-foreground mb-6">Phân bổ theo nguồn (Q1/2026)</h2>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Quảng cáo ⭐</span>
                  <span className="text-sm font-bold text-secondary">73.3%</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-secondary rounded-full" style={{ width: "73.3%" }}></div>
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-1">
                  <p>• Banner: 799,000đ/tháng × 3 = 2,397,000đ</p>
                  <p>• In-line: 199,000đ/tháng × 3 = 597,000đ</p>
                  <p>• Pop-up: 599,000đ/tháng × 3 = 1,797,000đ</p>
                </div>
              </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Gói Ngày</span>
                <span className="text-sm font-bold text-orange-600">
                  {(() => { const s = planStats.find(p => p.key === "daily"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return `${pct.toFixed(1)}%`; })()}
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(() => { const s = planStats.find(p => p.key === "daily"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return pct; })()}%` }}></div>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                <p>{fmt(planStats.find(p=>p.key==="daily")?.revenue ?? 0)}</p>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Gói Tuần</span>
                <span className="text-sm font-bold text-blue-600">
                  {(() => { const s = planStats.find(p => p.key === "weekly"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return `${pct.toFixed(1)}%`; })()}
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(() => { const s = planStats.find(p => p.key === "weekly"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return pct; })()}%` }}></div>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                <p>{fmt(planStats.find(p=>p.key==="weekly")?.revenue ?? 0)}</p>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Gói Tháng</span>
                <span className="text-sm font-bold text-emerald-600">
                  {(() => { const s = planStats.find(p => p.key === "monthly"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return `${pct.toFixed(1)}%`; })()}
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${(() => { const s = planStats.find(p => p.key === "monthly"); const pct = s && totalRevenue > 0 ? (s.revenue/totalRevenue)*100 : 0; return pct; })()}%` }}></div>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                <p>{fmt(planStats.find(p=>p.key==="monthly")?.revenue ?? 0)}</p>
              </div>
            </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <h2 className="text-xl font-bold text-foreground mb-6">Mục tiêu doanh thu</h2>
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Q1/2026 (Hiện tại)</span>
                  <span className="text-sm text-muted-foreground">{formatCurrency(53954891)}</span>
                </div>
                <div className="h-4 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-secondary to-green-600 rounded-full" style={{ width: "100%" }}></div>
                </div>
                <p className="text-xs text-secondary mt-1 font-medium">✓ Hoàn thành Q1!</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Q2/2026 (Dự kiến)</span>
                  <span className="text-sm text-muted-foreground">{formatCurrency(56841469)}</span>
                </div>
                <div className="h-4 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-primary to-primary-glow rounded-full" style={{ width: "100%" }}></div>
                </div>
                <p className="text-xs text-primary mt-1 font-medium">Tăng trưởng +5.3% so với Q1</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Tổng năm 2026</span>
                  <span className="text-sm text-muted-foreground">{formatCurrency(revenueData.quarterly[0].revenue + revenueData.quarterly[1].revenue * 3)}</span>
                </div>
                <div className="h-4 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-purple-500 to-pink-600 rounded-full" style={{ width: "100%" }}></div>
                </div>
                <p className="text-xs text-purple-600 mt-1 font-medium">Dự báo: 224.5M VND cả năm</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Revenue;
