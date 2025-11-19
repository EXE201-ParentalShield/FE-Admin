import { AdminLayout } from "@/components/layout/AdminLayout";
import { Search, Filter, MoreVertical, Building2, Users as UsersIcon, Baby } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type TabType = "organizations" | "parents" | "children";

const Users = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<TabType>("organizations");

  // Mock data for organizations - Currently empty (no B2B customers yet)
  const organizations: any[] = [];

  // Mock data for parents
  const parents = [
    {
      id: 1,
      name: "Nguyễn Văn A",
      email: "nguyenvana@gmail.com",
      plan: "premium",
      children: 2,
      devices: 4,
      joinDate: "2026-01-15",
      status: "active"
    },
    {
      id: 2,
      name: "Trần Thị B",
      email: "tranthib@gmail.com",
      plan: "freemium",
      children: 1,
      devices: 2,
      joinDate: "2026-02-20",
      status: "active"
    },
    {
      id: 3,
      name: "Lê Văn C",
      email: "levanc@gmail.com",
      plan: "premium",
      children: 3,
      devices: 6,
      joinDate: "2026-01-20",
      status: "active"
    },
  ];

  // Mock data for children
  const children = [
    {
      id: 1,
      name: "Nguyễn Minh D",
      age: 8,
      parentName: "Nguyễn Văn A",
      parentEmail: "nguyenvana@gmail.com",
      devices: 2,
      screenTime: "3h 25m",
      status: "active"
    },
    {
      id: 2,
      name: "Trần Hải E",
      age: 12,
      parentName: "Trần Thị B",
      parentEmail: "tranthib@gmail.com",
      devices: 2,
      screenTime: "4h 10m",
      status: "active"
    },
    {
      id: 3,
      name: "Lê Thảo F",
      age: 10,
      parentName: "Lê Văn C",
      parentEmail: "levanc@gmail.com",
      devices: 1,
      screenTime: "2h 45m",
      status: "active"
    },
  ];

  const tabs = [
    { id: "organizations" as TabType, label: "Tổ chức", icon: Building2, count: organizations.length },
    { id: "parents" as TabType, label: "Phụ huynh", icon: UsersIcon, count: parents.length },
    { id: "children" as TabType, label: "Trẻ em", icon: Baby, count: children.length },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Quản lý User</h1>
            <p className="text-muted-foreground mt-2">Quản lý tổ chức, phụ huynh và trẻ em</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-card rounded-xl shadow-sm border border-border p-2">
          <div className="flex gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all",
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{tab.label}</span>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-xs font-semibold",
                    activeTab === tab.id
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Tìm kiếm theo tên, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
              />
            </div>
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition flex items-center gap-2 text-foreground">
              <Filter className="h-5 w-5" />
              Lọc
            </button>
          </div>
        </div>

        {/* Organizations Table */}
        {activeTab === "organizations" && (
          <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
            {organizations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4">
                <Building2 className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Chưa có tổ chức nào</h3>
                <p className="text-sm text-muted-foreground text-center max-w-md">
                  Hiện tại chưa có tổ chức/trường học nào đăng ký sử dụng gói B2B Licensing
                </p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-muted border-b border-border">
                  <tr>
                    <th className="text-left p-4 text-sm font-semibold text-foreground">Tên tổ chức</th>
                    <th className="text-left p-4 text-sm font-semibold text-foreground">Email</th>
                    <th className="text-center p-4 text-sm font-semibold text-foreground">Học sinh</th>
                    <th className="text-center p-4 text-sm font-semibold text-foreground">Thiết bị</th>
                    <th className="text-left p-4 text-sm font-semibold text-foreground">Ngày tham gia</th>
                    <th className="text-center p-4 text-sm font-semibold text-foreground">Trạng thái</th>
                    <th className="text-center p-4 text-sm font-semibold text-foreground">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {organizations.map((org) => (
                    <tr key={org.id} className="hover:bg-muted/50 transition">
                      <td className="p-4">
                        <p className="font-medium text-foreground">{org.name}</p>
                      </td>
                      <td className="p-4 text-muted-foreground">{org.email}</td>
                      <td className="p-4 text-center text-foreground">{org.students}</td>
                      <td className="p-4 text-center text-foreground">{org.devices}</td>
                      <td className="p-4 text-muted-foreground">
                        {new Date(org.joinDate).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="p-4 text-center">
                        <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                          Hoạt động
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button className="p-2 hover:bg-muted rounded-lg transition">
                          <MoreVertical className="h-5 w-5 text-muted-foreground" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Parents Table */}
        {activeTab === "parents" && (
          <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Tên phụ huynh</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Email</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Gói dịch vụ</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Trẻ em</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Thiết bị</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Ngày tham gia</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Trạng thái</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {parents.map((parent) => (
                  <tr key={parent.id} className="hover:bg-muted/50 transition">
                    <td className="p-4">
                      <p className="font-medium text-foreground">{parent.name}</p>
                    </td>
                    <td className="p-4 text-muted-foreground">{parent.email}</td>
                    <td className="p-4 text-center">
                      <span className={cn(
                        "inline-flex px-3 py-1 rounded-full text-sm font-medium",
                        parent.plan === "premium"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}>
                        {parent.plan === "premium" ? "Premium" : "Freemium"}
                      </span>
                    </td>
                    <td className="p-4 text-center text-foreground">{parent.children}</td>
                    <td className="p-4 text-center text-foreground">{parent.devices}</td>
                    <td className="p-4 text-muted-foreground">
                      {new Date(parent.joinDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="p-4 text-center">
                      <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                        Hoạt động
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button className="p-2 hover:bg-muted rounded-lg transition">
                        <MoreVertical className="h-5 w-5 text-muted-foreground" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Children Table */}
        {activeTab === "children" && (
          <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Tên trẻ</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Tuổi</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Phụ huynh</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Thiết bị</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Thời gian màn hình</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Trạng thái</th>
                  <th className="text-center p-4 text-sm font-semibold text-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {children.map((child) => (
                  <tr key={child.id} className="hover:bg-muted/50 transition">
                    <td className="p-4">
                      <p className="font-medium text-foreground">{child.name}</p>
                    </td>
                    <td className="p-4 text-center text-foreground">{child.age} tuổi</td>
                    <td className="p-4">
                      <p className="text-sm text-foreground">{child.parentName}</p>
                      <p className="text-xs text-muted-foreground">{child.parentEmail}</p>
                    </td>
                    <td className="p-4 text-center text-foreground">{child.devices}</td>
                    <td className="p-4 text-center text-foreground">{child.screenTime}</td>
                    <td className="p-4 text-center">
                      <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                        Hoạt động
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button className="p-2 hover:bg-muted rounded-lg transition">
                        <MoreVertical className="h-5 w-5 text-muted-foreground" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Hiển thị {activeTab === "organizations" ? organizations.length : activeTab === "parents" ? parents.length : children.length} kết quả
          </p>
          <div className="flex gap-2">
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-foreground">
              Trước
            </button>
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg">1</button>
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-foreground">2</button>
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-foreground">3</button>
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-foreground">
              Sau
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Users;
