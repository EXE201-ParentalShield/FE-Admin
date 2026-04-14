import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  Users,
  Smartphone,
  DollarSign,
  TrendingUp,
  Award,
  BarChart2,
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { paymentService, type Payment } from "@/services/paymentService";
import { userService } from "@/services/userService";
import { deviceService } from "@/services/deviceService";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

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

const getValidTransactionCode = (p: Payment): string | null => {
  const candidates = [p.providerTxnRef, p.providerTransactionNo, p.orderId]
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);

  for (const code of candidates) {
    if (/^\d{13}$/.test(code)) return code;
  }

  return null;
};

const getPaymentDate = (p: Payment): Date | null => {
  const raw = p.paidAt ?? p.createdAt;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

const CHART_COLORS = ["#f97316", "#3b82f6", "#10b981", "#94a3b8"];

const getPlanDurationDays = (p: Payment): number => {
  const key = getPlanKey(p);
  if (key === "daily") return 1;
  if (key === "weekly") return 7;
  if (key === "monthly") return 30;
  return 0;
};

// ─── Build monthly revenue data ───────────────────────────────────────────────
function buildMonthlyRevenueData(payments: Payment[]) {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    const label = `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    const matched = payments.filter((p) => {
      const pd = getPaymentDate(p);
      if (!pd) return false;
      return pd.getFullYear() === d.getFullYear() && pd.getMonth() === d.getMonth();
    });
    return {
      month: label,
      revenue: matched.reduce((sum, p) => sum + getAmount(p), 0),
      count: matched.length,
    };
  });
}

function buildDailyRevenueData(payments: Payment[], days = 14) {
  const now = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (days - 1 - i));
    const label = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    const matched = payments.filter((p) => {
      const pd = getPaymentDate(p);
      if (!pd) return false;
      return pd.toDateString() === d.toDateString();
    });
    return {
      label,
      revenue: matched.reduce((sum, p) => sum + getAmount(p), 0),
      count: matched.length,
    };
  });
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
const StatCard = ({
  icon: Icon,
  title,
  value,
  change,
  color,
}: {
  icon: LucideIcon;
  title: string;
  value: string | number;
  change?: string;
  color: string;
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

// ─── MonthlyRevenueChart ──────────────────────────────────────────────────────
const MonthlyRevenueChart = ({
  loading,
  allSuccessPayments,
}: {
  loading: boolean;
  allSuccessPayments: Payment[];
}) => {
  const [periodMode, setPeriodMode] = useState<"month" | "day">("month");
  const monthlyData = buildMonthlyRevenueData(allSuccessPayments);
  const dailyData = buildDailyRevenueData(allSuccessPayments, 14);

  const chartData = periodMode === "month"
    ? monthlyData.map((m) => ({ label: m.month, revenue: m.revenue, count: m.count }))
    : dailyData;

  const currentRevenue = chartData[chartData.length - 1]?.revenue ?? 0;
  const previousRevenue = chartData[chartData.length - 2]?.revenue ?? 0;
  const growth =
    previousRevenue > 0
      ? (((currentRevenue - previousRevenue) / previousRevenue) * 100).toFixed(1)
      : null;

  const summaryData = periodMode === "month"
    ? monthlyData.slice(-4).map((m) => ({ label: m.month, revenue: m.revenue, count: m.count }))
    : dailyData.slice(-4);

  return (
    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-xl font-bold text-foreground">So sánh doanh thu</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {periodMode === "month" ? "12 tháng gần nhất" : "14 ngày gần nhất"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border border-border">
            <button
              onClick={() => setPeriodMode("month")}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                periodMode === "month"
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Theo tháng
            </button>
            <button
              onClick={() => setPeriodMode("day")}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                periodMode === "day"
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Theo ngày
            </button>
          </div>
          {!loading && growth !== null && (
            <div
              className={cn(
                "flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full",
                Number(growth) >= 0
                  ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                  : "bg-red-50 text-red-600 border border-red-200"
              )}
            >
              <TrendingUp className="h-4 w-4" />
              {Number(growth) >= 0 ? "+" : ""}{growth}% so với {periodMode === "month" ? "tháng trước" : "ngày trước"}
            </div>
          )}
        </div>
      </div>

      {/* 4 period gần nhất summary */}
      {!loading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 mt-4">
          {summaryData.map((m) => (
            <div key={m.label} className="bg-muted/50 rounded-lg p-3 border border-border">
              <p className="text-xs text-muted-foreground font-medium">{m.label}</p>
              <p className="text-base font-bold text-foreground mt-1">
                {m.revenue > 0 ? fmt(m.revenue) : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{m.count} giao dịch</p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="h-72 bg-muted rounded-xl animate-pulse" />
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={chartData}
            margin={{ top: 5, right: 20, left: 20, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              angle={-35}
              textAnchor="end"
              interval={0}
            />
            <YAxis
              yAxisId="left"
              tickFormatter={(v) =>
                v >= 1_000_000
                  ? `${(v / 1_000_000).toFixed(1)}M`
                  : `${(v / 1_000).toFixed(0)}K`
              }
              tick={{ fontSize: 12 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              allowDecimals={false}
              tick={{ fontSize: 12 }}
            />
            {/* ✅ FIX 1: formatter trong MonthlyRevenueChart */}
            <Tooltip
              formatter={(value, name) => {
                const num = typeof value === "number" ? value : 0;
                return name === "Doanh thu" ? [fmt(num), name] : [num, name];
              }}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 12 }} />
            <Bar
              yAxisId="left"
              dataKey="revenue"
              name="Doanh thu"
              fill="#3b82f6"
              radius={[5, 5, 0, 0]}
            />
            <Bar
              yAxisId="right"
              dataKey="count"
              name="Giao dịch"
              fill="#10b981"
              radius={[5, 5, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

// ─── ChartView ────────────────────────────────────────────────────────────────
const ChartView = ({
  loading,
  planStats,
  allSuccessPayments,
  parentCount,
  childrenCount,
  devicesCount,
}: {
  loading: boolean;
  planStats: PlanStat[];
  totalRevenue: number;
  allSuccessPayments: Payment[];
  parentCount: number;
  childrenCount: number;
  devicesCount: number;
}) => {
  const revenueData = planStats
    .filter((p) => p.label !== PLAN_META.other.label)
    .map((p) => ({
      name: p.label,
      "Doanh thu": p.revenue,
      "Giao dịch": p.count,
    }));

  const managedProfilesCount = Math.max(childrenCount, devicesCount);
  const userPieData = [
    { name: "Phụ huynh", value: parentCount },
    { name: "Trẻ em / Thiết bị", value: managedProfilesCount },
  ];

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    const count = allSuccessPayments.filter((p) => {
      const pd = new Date(p.paidAt ?? p.createdAt ?? "");
      return pd.toDateString() === d.toDateString();
    }).length;
    return { date: label, "Giao dịch": count };
  });

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-64 bg-muted rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Bar chart: Doanh thu theo gói */}
      <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
        <h2 className="text-xl font-bold text-foreground mb-6">Doanh thu theo gói</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={revenueData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 13 }} />
            <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 12 }} />
            {/* ✅ FIX 2: formatter trong ChartView BarChart */}
            <Tooltip
              formatter={(value, name) => {
                const num = typeof value === "number" ? value : 0;
                return name === "Doanh thu" ? [fmt(num), name] : [num, name];
              }}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Legend />
            <Bar dataKey="Doanh thu" radius={[6, 6, 0, 0]}>
              {revenueData.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly Revenue Chart */}
      <MonthlyRevenueChart loading={loading} allSuccessPayments={allSuccessPayments} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line chart: Giao dịch 7 ngày */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Giao dịch 7 ngày gần nhất</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={last7Days}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Line
                type="monotone"
                dataKey="Giao dịch"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 5, fill: "#3b82f6" }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart: Phân bố user */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Phân bố phụ huynh và hồ sơ quản lý</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={userPieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
              >
                {userPieData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              {/* ✅ FIX 3: formatter trong PieChart */}
              <Tooltip
                formatter={(value, name) => {
                  const num = typeof value === "number" ? value : 0;
                  return [num, name];
                }}
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Legend
                formatter={(value, entry) => (
                  <span style={{ color: "hsl(var(--foreground))", fontSize: 13 }}>
                    {value}: <strong>{(entry.payload as any)?.value ?? ""}</strong>
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<"stats" | "chart">("stats");
  const [usersCount, setUsersCount] = useState(0);
  const [parentCount, setParentCount] = useState(0);
  const [childrenCount, setChildrenCount] = useState(0);
  const [devicesCount, setDevicesCount] = useState(0);
  const [activeSubscriptions, setActiveSubscriptions] = useState(0);

  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [planStats, setPlanStats] = useState<PlanStat[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [allSuccessPayments, setAllSuccessPayments] = useState<Payment[]>([]);
  const [userMap, setUserMap] = useState<Record<number, string>>({});
  const [topPlan, setTopPlan] = useState<PlanStat | null>(null);
  const [totalSuccessCount, setTotalSuccessCount] = useState(0);

  useEffect(() => {
    const fetchPayments = async () => {
      setLoading(true);
      try {
        const list = await paymentService.getPayments();

        const success = list.filter(
          (p) => (p.status ?? "").toLowerCase() === "success"
        );
        const successWithValidCode = success.filter((p) => !!getValidTransactionCode(p));

        const map: Record<string, PlanStat> = {};
        for (const key of Object.keys(PLAN_META)) {
          map[key] = { ...PLAN_META[key], revenue: 0, count: 0 };
        }

        for (const p of successWithValidCode) {
          const key = getPlanKey(p);
          const bucket = map[key] ?? map["other"];
          bucket.revenue += getAmount(p);
          bucket.count += 1;
        }

        const sorted = Object.values(map)
          .filter((s) => s.count > 0)
          .sort((a, b) => b.revenue - a.revenue);

        const total = successWithValidCode.reduce((sum, p) => sum + getAmount(p), 0);
        const topByCount =
          Object.values(map)
            .filter((s) => s.count > 0)
            .sort((a, b) => b.count - a.count)[0] ?? null;

        setTotalRevenue(total);
        setPlanStats(sorted);
        setTopPlan(topByCount);
        setTotalSuccessCount(successWithValidCode.length);
        setAllSuccessPayments(successWithValidCode);

        // Active subscriptions = users having at least one unexpired successful transaction.
        const now = Date.now();
        const activeByUser = new Map<number, number>();
        for (const p of successWithValidCode) {
          if (typeof p.userId !== "number") continue;
          const paidDate = getPaymentDate(p);
          if (!paidDate) continue;
          const durationDays = getPlanDurationDays(p);
          if (durationDays <= 0) continue;

          const expiry = paidDate.getTime() + durationDays * 24 * 60 * 60 * 1000;
          if (expiry <= now) continue;

          const prev = activeByUser.get(p.userId) ?? 0;
          if (expiry > prev) activeByUser.set(p.userId, expiry);
        }
        setActiveSubscriptions(activeByUser.size);

        // Map user IDs to user names
        const recent = [...successWithValidCode]
          .sort(
            (a, b) =>
              (getPaymentDate(b)?.getTime() ?? 0) - (getPaymentDate(a)?.getTime() ?? 0)
          )
          .slice(0, 10);
        setRecentPayments(recent);
        const userIds = Array.from(
          new Set(
            recent
              .map((p) => p.userId)
              .filter((id): id is number => typeof id === "number")
          )
        );
        if (userIds.length > 0) {
          try {
            const users = await Promise.all(
              userIds.map((id) => userService.getUserById(id))
            );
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

        try {
          const [parents, devices] = await Promise.all([
            userService.getUsers({ role: "Parent" }),
            deviceService.getDevices(),
          ]);
          const children = devices.length;
          setParentCount(parents.length);
          setChildrenCount(children);
          setUsersCount(parents.length + children);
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard Admin</h1>
            <p className="text-muted-foreground mt-2">Tổng quan hệ thống Parental Shield</p>
          </div>

          {/* Toggle Số liệu / Biểu đồ */}
          <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border">
            <button
              onClick={() => setViewMode("stats")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                viewMode === "stats"
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Số liệu
            </button>
            <button
              onClick={() => setViewMode("chart")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                viewMode === "chart"
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BarChart2 className="h-4 w-4" />
              Biểu đồ
            </button>
          </div>
        </div>

        {viewMode === "stats" ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard icon={Users}      title="Tổng số User"              value={usersCount.toLocaleString()}          change="+12%" color="bg-primary"    />
              <StatCard icon={Smartphone} title="Thiết bị kết nối"          value={devicesCount.toLocaleString()}        change="+8%"  color="bg-purple-500" />
              <StatCard
                icon={DollarSign}
                title="Tổng doanh thu (thực tế)"
                value={loading ? "Đang tải…" : fmt(totalRevenue)}
                change="+15%"
                color="bg-secondary"
              />
              <StatCard icon={Award}      title="Subscription hoạt động"    value={activeSubscriptions.toLocaleString()} color="bg-orange-500" />
            </div>

            {/* Top Plan */}
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
              <h2 className="text-xl font-bold text-foreground mb-4">
                Gói nâng cấp được sử dụng nhiều nhất
              </h2>
              {loading ? (
                <div className="h-16 bg-muted rounded-lg animate-pulse" />
              ) : topPlan ? (
                <div className="rounded-xl border border-border p-5 bg-gradient-to-br from-muted/30 to-background space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{topPlan.emoji}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{topPlan.label}</span>
                          <span
                            className={cn(
                              "px-2 py-0.5 text-xs rounded-full border font-medium",
                              topPlan.bgColor,
                              topPlan.color,
                              topPlan.borderColor
                            )}
                          >
                            Gói phổ biến nhất ⭐
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {totalSuccessCount > 0
                            ? ((topPlan.count / totalSuccessCount) * 100).toFixed(1)
                            : "0.0"}
                          % tổng giao dịch
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">{topPlan.count} giao dịch</div>
                      <div className={cn("text-2xl font-bold", topPlan.color)}>{fmt(topPlan.revenue)}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Chưa có dữ liệu giao dịch thành công
                </p>
              )}
            </div>

            {/* Plan Stats: Ngày / Tuần / Tháng */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {["daily", "weekly", "monthly"].map((key) => {
                const plan = planStats.find((p) => p.label === PLAN_META[key].label);
                const meta = PLAN_META[key];
                return (
                  <div
                    key={key}
                    className={cn(
                      "bg-card p-6 rounded-xl shadow-sm border-2",
                      meta.borderColor
                    )}
                  >
                    {loading ? (
                      <div className="h-24 bg-muted rounded-lg animate-pulse" />
                    ) : (
                      <>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-2xl">{meta.emoji}</span>
                          <span className={cn("text-lg font-bold", meta.color)}>
                            {meta.label}
                          </span>
                        </div>
                        <p className={cn("text-3xl font-bold", meta.color)}>
                          {plan ? fmt(plan.revenue) : "0 ₫"}
                        </p>
                        <p className="text-sm text-muted-foreground mt-2">
                          {plan ? plan.count : 0} giao dịch thành công
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* So sánh doanh thu theo tháng */}
            <MonthlyRevenueChart loading={loading} allSuccessPayments={allSuccessPayments} />

            {/* User Distribution */}
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
              <h2 className="text-xl font-bold text-foreground mb-6">Phân bố người dùng</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="text-center p-4 bg-gradient-to-br from-primary/20 to-primary/10 rounded-lg border border-primary/20">
                  <Users className="h-8 w-8 text-primary mx-auto mb-2" />
                  <p className="text-sm text-primary font-medium">Phụ huynh</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{parentCount}</p>
                  <p className="text-xs text-muted-foreground mt-1">100% tổng users</p>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-pink-50 via-purple-50 to-purple-100 rounded-lg border border-purple-200">
                  <Smartphone className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-sm text-purple-700 font-medium">Trẻ em được quản lý / Thiết bị</p>
                  <p className="text-3xl font-bold text-purple-900 mt-1">{childrenCount}</p>
                  <p className="text-xs text-purple-600 mt-1">Tổng hồ sơ trẻ em đã liên kết thiết bị</p>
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
                        <th className="pb-2 pr-4 font-medium">User</th>
                        <th className="pb-2 pr-4 font-medium">Gói</th>
                        <th className="pb-2 pr-4 font-medium">Provider</th>
                        <th className="pb-2 pr-4 font-medium text-right">Số tiền</th>
                        <th className="pb-2 font-medium">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPayments.map((p) => {
                        const key = getPlanKey(p);
                        const meta = PLAN_META[key] ?? PLAN_META["other"];
                        const transactionCode = getValidTransactionCode(p) ?? "-";
                        return (
                          <tr
                            key={p.paymentId}
                            className="border-b border-border/50 hover:bg-muted/40 transition-colors"
                          >
                            <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">
                              {transactionCode}
                            </td>
                            <td className="py-2 pr-4">
                              {p.userId && userMap[p.userId] ? userMap[p.userId] : `User #${p.userId ?? "-"}`}
                            </td>
                            <td className="py-2 pr-4">
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-xs font-medium border",
                                  meta.bgColor,
                                  meta.color,
                                  meta.borderColor
                                )}
                              >
                                {meta.emoji} {meta.label}
                              </span>
                            </td>
                            <td className="py-2 pr-4">{p.provider}</td>
                            <td className="py-2 pr-4 text-right font-semibold">
                              {fmt(getAmount(p))}
                            </td>
                            <td className="py-2 text-xs text-muted-foreground">
                              {getPaymentDate(p)?.toLocaleString("vi-VN") ?? ""}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <ChartView
            loading={loading}
            planStats={planStats}
            totalRevenue={totalRevenue}
            allSuccessPayments={allSuccessPayments}
            parentCount={parentCount}
            childrenCount={childrenCount}
            devicesCount={devicesCount}
          />
        )}
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
