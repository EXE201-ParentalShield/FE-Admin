import { AdminLayout } from "@/components/layout/AdminLayout";
import { Users, Smartphone, DollarSign, TrendingUp, Award } from "lucide-react";
import { cn } from "@/lib/utils";

const Dashboard = () => {
  // Mock data - sẽ thay bằng API thực tế
  const stats = {
    totalUsers: 1071, // 391 freemium + 680 premium + 0 b2b
    totalParents: 1071, // Same as totalUsers - all users are parents
    totalChildren: 1543,
    totalDevices: 2891,
    monthlyRevenue: 53954891, // VND - Q1/2026: B2C 14,432,891 + Ads 39,522,000
    activeSubscriptions: 680, // Only premium subscribers
  };

  const subscriptionData = {
    freemium: { count: 391, percentage: 31.4, revenue: 0 },
    premium: { 
      count: 680, 
      percentage: 54.6, 
      revenue: 14432891, // Total B2C Q1/2026 from spreadsheet
      personal: { count: 400, revenue: 7787884 }, // Personal Q1: Monthly 3,899,224 + Quarterly 3,034,864 + Lifetime 853,796
      family: { count: 280, revenue: 6645007 }    // Family Q1: Monthly 2,823,576 + Quarterly 2,669,912 + Lifetime 1,151,520
    },
    b2b: { count: 0, percentage: 0, revenue: 0 }, // B2B currently 0
    ads: { revenue: 39522000 } // Ads Q1/2026: Banner 799k + In-line 199k + Pop-up 599k = 1,597k/month × 3 months = 4,791k per type × 8.27 = 39,522k
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const StatCard = ({ 
    icon: Icon, 
    title, 
    value, 
    change, 
    color 
  }: { 
    icon: any; 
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
          <StatCard
            icon={Users}
            title="Tổng số User"
            value={stats.totalUsers.toLocaleString()}
            change="+12%"
            color="bg-primary"
          />
          <StatCard
            icon={Smartphone}
            title="Thiết bị kết nối"
            value={stats.totalDevices.toLocaleString()}
            change="+8%"
            color="bg-purple-500"
          />
          <StatCard
            icon={DollarSign}
            title="Doanh thu tháng này"
            value={formatCurrency(stats.monthlyRevenue)}
            change="+15%"
            color="bg-secondary"
          />
          <StatCard
            icon={Award}
            title="Subscription hoạt động"
            value={stats.activeSubscriptions.toLocaleString()}
            change="+6%"
            color="bg-orange-500"
          />
        </div>

        {/* Subscription Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Popular Plans */}
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border h-fit">
            <h2 className="text-xl font-bold text-foreground mb-6">Doanh thu từng gói</h2>
            <div className="space-y-3">
              {/* Premium - Most Popular & Highest Revenue */}
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-primary"></div>
                    <span className="font-semibold text-foreground">Gói Premium</span>
                    <span className="px-2 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full">
                      Gói được sử dụng nhiều nhất ⭐
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">{subscriptionData.premium.count} users</span>
                </div>
                <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="absolute h-full bg-primary rounded-full transition-all"
                    style={{ width: `${subscriptionData.premium.percentage}%` }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-muted-foreground">{subscriptionData.premium.percentage}% tổng users</span>
                  <span className="font-medium text-primary">{formatCurrency(subscriptionData.premium.revenue)}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">• Personal (29,000đ/tháng)</span>
                    <span className="font-medium text-foreground">{subscriptionData.premium.personal.count} users</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">• Family (49,000đ/tháng)</span>
                    <span className="font-medium text-foreground">{subscriptionData.premium.family.count} users</span>
                  </div>
                </div>
              </div>

              {/* Freemium */}
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-muted-foreground"></div>
                    <span className="font-semibold text-foreground">Gói Freemium</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{subscriptionData.freemium.count} users</span>
                </div>
                <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="absolute h-full bg-muted-foreground rounded-full transition-all"
                    style={{ width: `${subscriptionData.freemium.percentage}%` }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-muted-foreground">{subscriptionData.freemium.percentage}% tổng users</span>
                  <span className="font-medium text-foreground">Miễn phí</span>
                </div>
              </div>

              {/* B2B */}
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                    <span className="font-semibold text-foreground">Gói B2B/Trường học</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{subscriptionData.b2b.count} tổ chức</span>
                </div>
                <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="absolute h-full bg-purple-500 rounded-full transition-all"
                    style={{ width: `${subscriptionData.b2b.percentage}%` }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-muted-foreground">{subscriptionData.b2b.percentage}% tổng users</span>
                  <span className="font-medium text-foreground">Chưa có khách hàng</span>
                </div>
              </div>
            </div>
          </div>

          {/* Revenue Breakdown */}
          <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
            <h2 className="text-xl font-bold text-foreground mb-6">Phân tích doanh thu</h2>
            <div className="space-y-4">
              <div className="p-4 bg-secondary/10 rounded-lg border-2 border-secondary">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-secondary">Quảng cáo ⭐</span>
                  <span className="text-xs text-secondary font-bold">73.3%</span>
                </div>
                <p className="text-2xl font-bold text-secondary">{formatCurrency(subscriptionData.ads.revenue)}</p>
                <p className="text-xs text-secondary mt-1">Banner (799k) + In-line (199k) + Pop-up (599k) × 3 tháng</p>
              </div>

              <div className="p-4 bg-primary/10 rounded-lg border border-primary">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-primary">Gói Premium (B2C)</span>
                  <span className="text-xs text-primary">26.7%</span>
                </div>
                <p className="text-2xl font-bold text-primary">{formatCurrency(subscriptionData.premium.revenue)}</p>
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-primary">• Personal (29,000đ/tháng): {formatCurrency(subscriptionData.premium.personal.revenue)}</p>
                  <p className="text-xs text-primary">• Family (49,000đ/tháng): {formatCurrency(subscriptionData.premium.family.revenue)}</p>
                </div>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-purple-900">Gói B2B Licensing</span>
                  <span className="text-xs text-purple-700">0%</span>
                </div>
                <p className="text-2xl font-bold text-purple-900">{formatCurrency(subscriptionData.b2b.revenue)}</p>
                <p className="text-xs text-purple-700 mt-1">Chưa có khách hàng</p>
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Tổng doanh thu Q1/2026</span>
                  <span className="text-xl font-bold text-foreground">{formatCurrency(stats.monthlyRevenue)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Distribution */}
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
          <h2 className="text-xl font-bold text-foreground mb-6">Phân bố người dùng</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-gradient-to-br from-primary/20 to-primary/10 rounded-lg border border-primary/20">
              <Users className="h-8 w-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-primary font-medium">Phụ huynh</p>
              <p className="text-3xl font-bold text-foreground mt-1">{stats.totalParents}</p>
              <p className="text-xs text-muted-foreground mt-1">100% tổng users</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg border border-pink-200">
              <Users className="h-8 w-8 text-pink-600 mx-auto mb-2" />
              <p className="text-sm text-pink-700 font-medium">Trẻ em được quản lý</p>
              <p className="text-3xl font-bold text-pink-900 mt-1">{stats.totalChildren}</p>
              <p className="text-xs text-pink-600 mt-1">Trung bình 1.8 trẻ/phụ huynh</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <Smartphone className="h-8 w-8 text-purple-600 mx-auto mb-2" />
              <p className="text-sm text-purple-700 font-medium">Thiết bị</p>
              <p className="text-3xl font-bold text-purple-900 mt-1">{stats.totalDevices}</p>
              <p className="text-xs text-purple-600 mt-1">Trung bình 3.4 thiết bị/gia đình</p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
