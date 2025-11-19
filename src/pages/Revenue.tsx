import { AdminLayout } from "@/components/layout/AdminLayout";
import { TrendingUp, DollarSign, Target } from "lucide-react";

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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-gradient-to-br from-secondary to-emerald-600 text-white p-6 rounded-xl shadow-lg">
            <DollarSign className="h-8 w-8 mb-3 opacity-80" />
            <p className="text-sm opacity-90 mb-1">Tổng doanh thu tháng này</p>
            <p className="text-3xl font-bold">{formatCurrency(revenueData.total)}</p>
            <p className="text-sm mt-2 opacity-90 flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              +{revenueData.growth}% so với tháng trước
            </p>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-sm border border-primary">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">💎</span>
              <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
                Premium (B2C)
              </span>
            </div>
            <p className="text-sm text-primary font-medium mb-1">Doanh thu Premium</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(revenueData.byPlan.b2c)}</p>
            <div className="text-xs text-primary mt-2 space-y-1">
              <p>• Personal: 29,000đ/tháng</p>
              <p>• Family: 49,000đ/tháng</p>
            </div>
            <p className="text-xs text-primary/80 mt-2">26.7% tổng doanh thu Q1</p>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-sm border border-purple-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">🏢</span>
              <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                B2B
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Doanh thu B2B Licensing</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(revenueData.byPlan.b2b)}</p>
            <p className="text-xs text-muted-foreground mt-1">Chưa có khách hàng</p>
            <p className="text-xs text-muted-foreground mt-1">0% tổng doanh thu</p>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-sm border-2 border-secondary">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">📢</span>
              <span className="text-xs font-medium text-secondary bg-secondary/10 px-2 py-1 rounded-full">
                Ads ⭐
                Ads
              </span>
            </div>
            <p className="text-sm text-secondary font-medium mb-1">Doanh thu Quảng cáo (Chính)</p>
            <p className="text-2xl font-bold text-secondary">{formatCurrency(revenueData.byPlan.ads)}</p>
            <p className="text-xs text-secondary mt-1">Banner + In-line + Pop-up × 3 tháng</p>
            <p className="text-xs text-secondary/80 mt-2">🎯 73.3% tổng doanh thu Q1</p>
          </div>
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
                  <span className="text-sm font-medium text-foreground">Premium Subscription (B2C)</span>
                  <span className="text-sm font-bold text-primary">26.7%</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: "26.7%" }}></div>
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-1">
                  <p>• Personal: 29,000đ/tháng</p>
                  <p>• Family: 49,000đ/tháng</p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">B2B Licensing</span>
                  <span className="text-sm font-bold text-foreground">0%</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full" style={{ width: "0%" }}></div>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  <p>Chưa có khách hàng B2B</p>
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
