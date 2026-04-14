import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  Search, Filter, MoreVertical, Users as UsersIcon, Baby,
  Loader2, X, CheckCircle2, AlertCircle, Eye, EyeOff, UserPlus,
  Trash2, Pencil, RotateCcw, ShieldCheck,
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { userService, UserRole, UserRoleMap, type User } from "@/services/userService";
import { deviceService, type Device } from "@/services/deviceService";
import { useToast } from "@/hooks/use-toast";

type TabType = "parents" | "children";

type ChildDeviceRow = Device & {
  parentDisplayName: string;
  resolvedParentId: number | null;
  resolvedChildUsername: string;
  resolvedChildName: string;
};

const parseDeviceIdentity = (deviceUniqueId?: string) => {
  const raw = String(deviceUniqueId ?? "").trim();
  if (!raw) return { parentId: null as number | null, username: "" };

  // Expected pattern from many records: <parentId>_<username>_<timestamp>
  const parts = raw.split("_").filter(Boolean);
  if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
    return { parentId: Number(parts[0]), username: parts[1] ?? "" };
  }

  return { parentId: null as number | null, username: "" };
};

const getRoleLabel = (role: string): string =>
  UserRoleMap[role as keyof typeof UserRoleMap] ?? "Unknown";

const getRoleStyle = (role: string): string => {
  switch (role) {
    case UserRole.Admin:  return "bg-purple-100 text-purple-700 border border-purple-200";
    case UserRole.Parent: return "bg-blue-100 text-blue-700 border border-blue-200";
    case UserRole.Child:  return "bg-emerald-100 text-emerald-700 border border-emerald-200";
    default:              return "bg-gray-100 text-gray-700 border border-gray-200";
  }
};

// ─── Animated Modal Wrapper ────────────────────────────────────────────────
const Modal = ({
  open, onClose, children, maxWidth = "max-w-2xl",
}: {
  open: boolean; onClose: () => void; children: React.ReactNode; maxWidth?: string;
}) => {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    } else {
      setVisible(false);
      const t = setTimeout(() => setMounted(false), 250);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!mounted) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-[250ms]",
        visible ? "bg-black/50 backdrop-blur-sm" : "bg-black/0"
      )}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={cn(
        "bg-card rounded-2xl shadow-2xl border border-border w-full max-h-[90vh] overflow-y-auto transition-all duration-[250ms]",
        maxWidth,
        visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-4"
      )}>
        {children}
      </div>
    </div>
  );
};

// ─── Success Modal ─────────────────────────────────────────────────────────
type SuccessType = "success" | "delete" | "restore";

const SUCCESS_CONFIG: Record<SuccessType, {
  bg: string; border: string; iconBg: string; iconColor: string; pingColor: string;
  icon: React.ElementType; barColor: string; titleColor: string; descColor: string; btnClass: string;
}> = {
  success: {
    bg: "bg-emerald-50", border: "border-emerald-200",
    iconBg: "bg-emerald-100", iconColor: "text-emerald-600", pingColor: "bg-emerald-200",
    icon: CheckCircle2, barColor: "bg-emerald-500",
    titleColor: "text-emerald-900", descColor: "text-emerald-700",
    btnClass: "border-emerald-300 hover:bg-emerald-100 text-emerald-800",
  },
  delete: {
    bg: "bg-red-50", border: "border-red-200",
    iconBg: "bg-red-100", iconColor: "text-red-600", pingColor: "bg-red-200",
    icon: Trash2, barColor: "bg-red-500",
    titleColor: "text-red-900", descColor: "text-red-700",
    btnClass: "border-red-300 hover:bg-red-100 text-red-800",
  },
  restore: {
    bg: "bg-blue-50", border: "border-blue-200",
    iconBg: "bg-blue-100", iconColor: "text-blue-600", pingColor: "bg-blue-200",
    icon: RotateCcw, barColor: "bg-blue-500",
    titleColor: "text-blue-900", descColor: "text-blue-700",
    btnClass: "border-blue-300 hover:bg-blue-100 text-blue-800",
  },
};

const SuccessModal = ({
  open, onClose, title, description, type = "success",
}: {
  open: boolean; onClose: () => void; title: string; description?: string; type?: SuccessType;
}) => {
  // Auto-close after 2.8s
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, 2800);
    return () => clearTimeout(t);
  }, [open]);

  const cfg = SUCCESS_CONFIG[type];
  const Icon = cfg.icon;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-xs">
      <div className={cn("rounded-2xl overflow-hidden border", cfg.bg, cfg.border)}>
        {/* Auto-close progress bar */}
        <div className="h-1 w-full bg-black/10 overflow-hidden">
          {open && (
            <div
              className={cn("h-full w-full origin-left", cfg.barColor)}
              style={{ animation: "progress-shrink 2.8s linear forwards" }}
            />
          )}
        </div>

        <div className="px-7 pt-8 pb-7 flex flex-col items-center text-center gap-5">
          {/* Pulsing icon */}
          <div className="relative flex items-center justify-center w-20 h-20">
            <div className={cn("absolute inset-0 rounded-full animate-ping opacity-30", cfg.pingColor)} />
            <div className={cn("absolute inset-2 rounded-full animate-ping opacity-20 animation-delay-150", cfg.pingColor)} />
            <div className={cn("relative h-16 w-16 rounded-full flex items-center justify-center shadow-md", cfg.iconBg)}>
              <Icon className={cn("h-8 w-8", cfg.iconColor)} strokeWidth={2} />
            </div>
          </div>

          {/* Text */}
          <div className="space-y-1.5">
            <h3 className={cn("text-lg font-bold tracking-tight", cfg.titleColor)}>{title}</h3>
            {description && (
              <p className={cn("text-sm leading-relaxed", cfg.descColor)}>{description}</p>
            )}
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className={cn(
              "px-6 py-2 rounded-xl text-sm font-medium border transition-colors bg-white/70 backdrop-blur-sm",
              cfg.btnClass
            )}
          >
            Đóng
          </button>
        </div>
      </div>

      <style>{`
        @keyframes progress-shrink {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
        .animation-delay-150 { animation-delay: 150ms; }
      `}</style>
    </Modal>
  );
};

// ─── Field with inline validation ─────────────────────────────────────────
const Field = ({ label, required, error, children }: {
  label: string; required?: boolean; error?: string; children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-foreground">
      {label}{required && <span className="text-destructive ml-0.5">*</span>}
    </label>
    {children}
    {error && (
      <p className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-top-1 duration-200">
        <AlertCircle className="h-3 w-3 shrink-0" />{error}
      </p>
    )}
  </div>
);

const inputBase = "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground transition-colors";
const inputClass = (error?: string) => cn(inputBase, error ? "border-destructive focus:ring-destructive/30" : "border-input");

// ─── Password Input ────────────────────────────────────────────────────────
const PasswordInput = ({ value, onChange, placeholder, error }: {
  value: string; onChange: (v: string) => void; placeholder?: string; error?: string;
}) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} value={value}
        onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={cn(inputClass(error), "pr-10")}
      />
      <button type="button" tabIndex={-1} onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

// ─── Password Strength ─────────────────────────────────────────────────────
const PasswordStrength = ({ password }: { password: string }) => {
  if (!password) return null;
  const checks = [password.length >= 6, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const labels = ["Yếu", "Trung bình", "Khá", "Mạnh"];
  const colors = ["bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-emerald-500"];
  return (
    <div className="space-y-1.5 mt-1">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <div key={i} className={cn("h-1 flex-1 rounded-full transition-all duration-300", i < score ? colors[score-1] : "bg-muted")} />
        ))}
      </div>
      <p className={cn("text-xs font-medium", score >= 3 ? "text-emerald-600" : score >= 2 ? "text-yellow-600" : "text-red-500")}>
        Độ mạnh: {labels[score-1] ?? "Quá yếu"}
      </p>
    </div>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────
const Users = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<TabType>("parents");
  const [users, setUsers] = useState<User[]>([]);
  const [childDevices, setChildDevices] = useState<ChildDeviceRow[]>([]);
  const [parentCount, setParentCount] = useState(0);
  const [childrenCount, setChildrenCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadedTabs, setLoadedTabs] = useState<{ parents: boolean; children: boolean }>({
    parents: false,
    children: false,
  });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  // ── Success Modal ──
  const [successModal, setSuccessModal] = useState<{
    open: boolean; title: string; description: string; type: SuccessType;
  }>({ open: false, title: "", description: "", type: "success" });

  const showSuccess = (title: string, description: string, type: SuccessType = "success") =>
    setSuccessModal({ open: true, title, description, type });

  // ── Forms ──
  const [editForm, setEditForm] = useState({
    username: "", email: "", fullName: "", phoneNumber: "", role: UserRole.Parent as string,
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const [createForm, setCreateForm] = useState({
    username: "", email: "", fullName: "", phoneNumber: "",
    role: UserRole.Parent as string, password: "", confirmPassword: "",
  });
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const { toast } = useToast();
  const roleMap: Record<string, number> = { "Admin": 1, "Parent": 2, "Child": 3 };

  // ── Validation ──
  const validateEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const validatePhone = (v: string) => !v || /^[0-9]{9,11}$/.test(v.replace(/\s/g, ""));

  const validateEditForm = () => {
    const errs: Record<string, string> = {};
    if (!editForm.username.trim()) errs.username = "Username không được để trống";
    else if (editForm.username.length < 3) errs.username = "Username phải ít nhất 3 ký tự";
    if (!editForm.email.trim()) errs.email = "Email không được để trống";
    else if (!validateEmail(editForm.email)) errs.email = "Email không hợp lệ";
    if (!editForm.fullName.trim()) errs.fullName = "Họ tên không được để trống";
    if (!validatePhone(editForm.phoneNumber)) errs.phoneNumber = "Số điện thoại không hợp lệ (9-11 số)";
    setEditErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateCreateForm = () => {
    const errs: Record<string, string> = {};
    if (!createForm.username.trim()) errs.username = "Username không được để trống";
    else if (createForm.username.length < 3) errs.username = "Username phải ít nhất 3 ký tự";
    if (!createForm.email.trim()) errs.email = "Email không được để trống";
    else if (!validateEmail(createForm.email)) errs.email = "Email không hợp lệ";
    if (!createForm.fullName.trim()) errs.fullName = "Họ tên không được để trống";
    if (!validatePhone(createForm.phoneNumber)) errs.phoneNumber = "Số điện thoại không hợp lệ (9-11 số)";
    if (!createForm.password) errs.password = "Mật khẩu không được để trống";
    else if (createForm.password.length < 6) errs.password = "Mật khẩu phải ít nhất 6 ký tự";
    if (!createForm.confirmPassword) errs.confirmPassword = "Vui lòng xác nhận mật khẩu";
    else if (createForm.password !== createForm.confirmPassword) errs.confirmPassword = "Mật khẩu không khớp";
    setCreateErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Fetch ──
  useEffect(() => {
    const fetchCounts = async () => {
      try { const d = await userService.getUsers({ role: "Parent" }); setParentCount(d.length); } catch {}
      try { const d = await deviceService.getDevices(); setChildrenCount(d.length); } catch {}
    };
    fetchCounts();
  }, []);

  const fetchUsers = async (tab: TabType = activeTab, force = false) => {
    if (tab === "parents" && loadedTabs.parents && !force) return;
    if (tab === "children" && loadedTabs.children && !force) return;

    if (tab === "parents") {
      try {
        setIsLoading(true);
        const data = await userService.getUsers({ role: "Parent" });
        setUsers(data);
        setParentCount(data.length);
        setLoadedTabs(prev => ({ ...prev, parents: true }));
      } catch { toast({ title: "Lỗi tải dữ liệu", description: "Không thể tải danh sách phụ huynh.", variant: "destructive" }); }
      finally { setIsLoading(false); }
    } else if (tab === "children") {
      try {
        setIsLoading(true);
        const [devices, parents] = await Promise.all([
          deviceService.getDevices(),
          userService.getUsers({ role: "Parent" }),
        ]);

        const parentMap = new Map<number, string>();
        for (const p of parents) {
          parentMap.set(p.userId, (p.fullName || p.username || `Parent #${p.userId}`).trim());
        }

        const rows: ChildDeviceRow[] = devices.map((d) => {
          const parsed = parseDeviceIdentity(d.deviceUniqueId);
          const parentId = Number(d.parentId ?? parsed.parentId ?? 0);
          const resolvedParentId = parentId > 0 ? parentId : null;
          const resolvedChildUsername = String(d.username ?? parsed.username ?? "").trim();
          const resolvedChildName = String(d.childName ?? resolvedChildUsername ?? "").trim();
          const parentDisplayName = parentMap.get(parentId) ?? (parentId > 0 ? `Parent #${parentId}` : "Không xác định");
          return {
            ...d,
            parentDisplayName,
            resolvedParentId,
            resolvedChildUsername,
            resolvedChildName,
          };
        });

        setChildDevices(rows);
        setChildrenCount(rows.length);
        setLoadedTabs(prev => ({ ...prev, children: true }));
      } catch { toast({ title: "Lỗi tải dữ liệu", description: "Không thể tải danh sách trẻ em.", variant: "destructive" }); }
      finally { setIsLoading(false); }
    }
  };

  useEffect(() => { fetchUsers(activeTab); }, [activeTab]);

  // ── Modal handlers ──
  const openUserModal = async (user: User) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);

    try {
      const detail = await userService.getUserById(user.userId);
      setSelectedUser((prev) => {
        if (!prev || prev.userId !== user.userId) return prev;
        return {
          ...prev,
          ...detail,
          createdAt: detail.createdAt ?? prev.createdAt,
        };
      });
    } catch {
      // Keep modal data from list API if detail request fails.
    }
  };
  const closeAll = () => {
    setIsUserModalOpen(false); setIsEditModalOpen(false);
    setIsDeleteModalOpen(false); setIsCreateModalOpen(false);
    setSelectedUser(null); setEditErrors({}); setCreateErrors({});
  };

  useEffect(() => {
    if (selectedUser && isEditModalOpen) {
      setEditForm({
        username: selectedUser.username, email: selectedUser.email,
        fullName: selectedUser.fullName, phoneNumber: selectedUser.phoneNumber || "",
        role: selectedUser.role,
      });
      setEditErrors({});
    }
  }, [selectedUser, isEditModalOpen]);

  // ── Submit handlers ──
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEditForm() || !selectedUser) return;
    setIsSubmitting(true);
    try {
      await userService.updateUser(selectedUser.userId, {
        username: editForm.username, email: editForm.email,
        fullName: editForm.fullName, phoneNumber: editForm.phoneNumber || undefined,
        role: roleMap[editForm.role] ?? 2,
      });
      closeAll(); fetchUsers(activeTab, true);
      showSuccess("Cập nhật thành công!", `Thông tin của ${editForm.fullName} đã được lưu.`, "success");
    } catch {
      toast({ title: "Lỗi cập nhật", description: "Không thể cập nhật user. Vui lòng thử lại.", variant: "destructive" });
    } finally { setIsSubmitting(false); }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCreateForm()) return;
    setIsSubmitting(true);
    const name = createForm.fullName;
    try {
      await userService.createUser({
        username: createForm.username, email: createForm.email,
        fullName: createForm.fullName, phoneNumber: createForm.phoneNumber || undefined,
        role: roleMap[createForm.role] ?? 2, password: createForm.password,
      });
      closeAll(); fetchUsers(activeTab, true);
      setCreateForm({ username: "", email: "", fullName: "", phoneNumber: "", role: UserRole.Parent, password: "", confirmPassword: "" });
      showSuccess("Tạo người dùng thành công!", `${name} đã được thêm vào hệ thống.`, "success");
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || "Không thể tạo người dùng. Vui lòng thử lại.";
      toast({ title: "Lỗi tạo người dùng", description: msg, variant: "destructive" });
    } finally { setIsSubmitting(false); }
  };

  const confirmDelete = async () => {
    if (!selectedUser) return;
    setIsDeleting(true);
    const name = selectedUser.username;
    try {
      await userService.deleteUser(selectedUser.userId);
      closeAll(); fetchUsers(activeTab, true);
      showSuccess("Đã xóa người dùng!", `Tài khoản ${name} đã bị vô hiệu hóa.`, "delete");
    } catch {
      toast({ title: "Lỗi xóa người dùng", description: "Không thể xóa người dùng. Vui lòng thử lại.", variant: "destructive" });
    } finally { setIsDeleting(false); }
  };

  const handleRestore = async () => {
    if (!selectedUser) return;
    setIsRestoring(true);
    const name = selectedUser.username;
    try {
      await userService.restoreUser(selectedUser.userId);
      closeAll(); fetchUsers(activeTab, true);
      showSuccess("Khôi phục thành công!", `Tài khoản ${name} đã được kích hoạt lại.`, "restore");
    } catch {
      toast({ title: "Lỗi khôi phục", description: "Không thể khôi phục user. Vui lòng thử lại.", variant: "destructive" });
    } finally { setIsRestoring(false); }
  };

  const filteredUsers = users.filter(u =>
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredChildren = childDevices.filter((d) => {
    const q = searchTerm.toLowerCase();
    if (!q) return true;

    const childName = String(d.resolvedChildName ?? "").toLowerCase();
    const childUsername = String(d.resolvedChildUsername ?? "").toLowerCase();
    const parentName = d.parentDisplayName.toLowerCase();
    const deviceName = String(d.deviceName ?? "").toLowerCase();

    return childName.includes(q) || childUsername.includes(q) || parentName.includes(q) || deviceName.includes(q);
  });

  const currentTotal = activeTab === "children" ? filteredChildren.length : filteredUsers.length;

  const [page, setPage] = useState(1);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(currentTotal / pageSize));
  const pageStartIndex = (page - 1) * pageSize;
  const paginatedUsers = filteredUsers.slice(pageStartIndex, pageStartIndex + pageSize);
  const paginatedChildren = filteredChildren.slice(pageStartIndex, pageStartIndex + pageSize);

  useEffect(() => { setPage(1); }, [activeTab, searchTerm]);
  useEffect(() => {
    const tp = Math.max(1, Math.ceil(currentTotal / pageSize));
    if (page > tp) setPage(tp);
  }, [currentTotal, page]);

  const tabs = [
    { id: "parents"       as TabType, label: "Phụ huynh", icon: UsersIcon, count: parentCount },
    { id: "children"      as TabType, label: "Trẻ em",    icon: Baby,      count: childrenCount },
  ];

  const roleOptions = [
    { value: UserRole.Admin,   label: "Admin",  icon: ShieldCheck },
    { value: UserRole.Parent,  label: "Parent", icon: UsersIcon },
    { value: UserRole.Child,   label: "Child",  icon: Baby },
  ];

  // Create form không cho phép tạo trực tiếp tài khoản Child
  const createRoleOptions = [
    { value: UserRole.Admin,   label: "Admin",  icon: ShieldCheck },
    { value: UserRole.Parent,  label: "Parent", icon: UsersIcon },
  ];

  const UserTable = ({ showRole = false }: { showRole?: boolean }) => (
    <div className="overflow-x-auto min-h-[360px]">
      <table className="w-full table-fixed min-w-[980px]">
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[24%]" />
          <col className="w-[14%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
          <col className="w-[10%]" />
        </colgroup>
      <thead className="bg-muted/60 border-b border-border">
        <tr>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Người dùng</th>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email</th>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Điện thoại</th>
          {showRole && <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Vai trò</th>}
          <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trạng thái</th>
          <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hành động</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {paginatedUsers.map((user) => (
          <tr key={user.userId} className="hover:bg-muted/40 transition-colors group">
            <td className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-sm font-semibold text-primary">{user.fullName?.charAt(0)?.toUpperCase() ?? "?"}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground leading-tight truncate" title={user.fullName}>{user.fullName}</p>
                  <p className="text-xs text-muted-foreground truncate" title={user.username}>{user.username}</p>
                </div>
              </div>
            </td>
            <td className="p-4 text-sm text-muted-foreground truncate" title={user.email}>{user.email}</td>
            <td className="p-4 text-sm text-muted-foreground truncate" title={user.phoneNumber || "—"}>{user.phoneNumber || "—"}</td>
            {showRole && (
              <td className="p-4 text-center">
                <span className={cn("inline-flex px-2.5 py-1 rounded-full text-xs font-medium", getRoleStyle(user.role))}>
                  {getRoleLabel(user.role)}
                </span>
              </td>
            )}
            <td className="p-4 text-center">
              <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                user.isDeleted ? "bg-red-50 text-red-600 border border-red-200" : "bg-emerald-50 text-emerald-600 border border-emerald-200"
              )}>
                <span className={cn("h-1.5 w-1.5 rounded-full", user.isDeleted ? "bg-red-500" : "bg-emerald-500")} />
                {user.isDeleted ? "Đã xóa" : "Hoạt động"}
              </span>
            </td>
            <td className="p-4 text-center">
              <button className="p-2 hover:bg-muted rounded-lg transition-colors opacity-0 group-hover:opacity-100" onClick={() => openUserModal(user)}>
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
      </table>
    </div>
  );

  const ChildTable = () => (
    <div className="overflow-x-auto min-h-[360px]">
      <table className="w-full table-fixed min-w-[980px]">
        <colgroup>
          <col className="w-[14%]" />
          <col className="w-[22%]" />
          <col className="w-[24%]" />
          <col className="w-[24%]" />
          <col className="w-[16%]" />
        </colgroup>
      <thead className="bg-muted/60 border-b border-border">
        <tr>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Device ID</th>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trẻ em</th>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Thiết bị</th>
          <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phụ huynh</th>
          <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trạng thái</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {paginatedChildren.map((d) => {
          const childName = d.resolvedChildName || "N/A";
          const parentLabel = d.parentDisplayName !== "Không xác định"
            ? d.parentDisplayName
            : (d.resolvedParentId ? `Parent #${d.resolvedParentId}` : "Không xác định");
          return (
            <tr key={d.deviceId} className="hover:bg-muted/40 transition-colors">
              <td className="p-4 text-sm font-medium text-foreground">{d.deviceId}</td>
              <td className="p-4 text-sm text-foreground truncate" title={childName}>{childName}</td>
              <td className="p-4 text-sm text-muted-foreground truncate" title={d.deviceName}>{d.deviceName}</td>
              <td className="p-4 text-sm font-medium text-foreground truncate" title={parentLabel}>{parentLabel}</td>
              <td className="p-4 text-center">
                <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                  d.isLocked ? "bg-orange-50 text-orange-600 border border-orange-200" : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                )}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", d.isLocked ? "bg-orange-500" : "bg-emerald-500")} />
                  {d.isLocked ? "Đã khóa" : "Hoạt động"}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
      </table>
    </div>
  );

  const EmptyState = ({ icon: Icon, title }: { icon: React.ElementType; title: string }) => (
    <div className="flex flex-col items-center justify-center py-20 px-4 gap-3">
      <div className="h-16 w-16 rounded-2xl bg-muted/60 flex items-center justify-center">
        <Icon className="h-8 w-8 text-muted-foreground/50" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
    </div>
  );

  const LoadingState = () => (
    <div className="flex items-center justify-center py-20 gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm">Đang tải dữ liệu...</span>
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Quản lý User</h1>
            <p className="text-muted-foreground mt-1 text-sm">Quản lý phụ huynh và trẻ em</p>
          </div>
          <button onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-all shadow-sm flex items-center gap-2 text-sm font-medium"
          >
            <UserPlus className="h-4 w-4" />Tạo Người Dùng Mới
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-card rounded-xl shadow-sm border border-border p-1.5">
          <div className="flex gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={cn("flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all text-sm font-medium",
                    activeTab === tab.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />{tab.label}
                  <span className={cn("px-1.5 py-0.5 rounded-full text-xs font-semibold",
                    activeTab === tab.id ? "bg-white/20 text-inherit" : "bg-muted text-muted-foreground"
                  )}>{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search */}
        <div className="bg-card p-3 rounded-xl shadow-sm border border-border">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input type="text" placeholder="Tìm kiếm theo tên, email, username..."
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-9 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground text-sm"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition flex items-center gap-2 text-sm text-foreground">
              <Filter className="h-4 w-4" />Lọc
            </button>
            <button
              onClick={() => fetchUsers(activeTab, true)}
              disabled={isLoading}
              className={cn(
                "px-4 py-2 border rounded-lg transition flex items-center gap-2 text-sm",
                isLoading
                  ? "border-input text-muted-foreground opacity-60"
                  : "border-input hover:bg-muted text-foreground"
              )}
            >
              <RotateCcw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              Làm mới
            </button>
          </div>
        </div>

        {/* Tables */}
        <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden min-h-[420px]">
          {activeTab === "parents" && (isLoading ? <LoadingState /> : filteredUsers.length === 0 ? <EmptyState icon={UsersIcon} title="Không có phụ huynh nào" /> : <UserTable showRole />)}
          {activeTab === "children" && (isLoading ? <LoadingState /> : filteredChildren.length === 0 ? <EmptyState icon={Baby} title="Không có trẻ em nào" /> : <ChildTable />)}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Hiển thị {activeTab === "children" ? paginatedChildren.length : paginatedUsers.length} / {currentTotal} kết quả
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
      </div>

      {/* ══ MODAL CHI TIẾT ══ */}
      <Modal open={isUserModalOpen} onClose={() => setIsUserModalOpen(false)}>
        {selectedUser && (
          <>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">{selectedUser.fullName?.charAt(0)?.toUpperCase()}</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">{selectedUser.fullName}</h2>
                  <p className="text-sm text-muted-foreground">@{selectedUser.username}</p>
                </div>
              </div>
              <button onClick={() => setIsUserModalOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Thông tin cá nhân</h3>
                  <div className="space-y-3">
                    {[
                      { label: "Họ tên", value: selectedUser.fullName },
                      { label: "Username", value: `@${selectedUser.username}` },
                      { label: "Email", value: selectedUser.email },
                      { label: "Số điện thoại", value: selectedUser.phoneNumber || "—" },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-muted/40 rounded-lg px-3 py-2.5">
                        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                        <p className="text-sm font-medium text-foreground">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tài khoản</h3>
                  <div className="space-y-3">
                    <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                      <p className="text-xs text-muted-foreground mb-1">Vai trò</p>
                      <span className={cn("inline-flex px-2.5 py-1 rounded-full text-xs font-medium", getRoleStyle(selectedUser.role))}>
                        {getRoleLabel(selectedUser.role)}
                      </span>
                    </div>
                    <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                      <p className="text-xs text-muted-foreground mb-1">Trạng thái</p>
                      <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                        selectedUser.isDeleted ? "bg-red-50 text-red-600 border border-red-200" : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                      )}>
                        <span className={cn("h-1.5 w-1.5 rounded-full", selectedUser.isDeleted ? "bg-red-500" : "bg-emerald-500")} />
                        {selectedUser.isDeleted ? "Đã xóa" : "Hoạt động"}
                      </span>
                    </div>
                    <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                      <p className="text-xs text-muted-foreground mb-0.5">User ID</p>
                      <p className="text-sm font-mono font-medium text-foreground">#{selectedUser.userId}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={() => setIsUserModalOpen(false)} className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground">Đóng</button>
                {selectedUser.isDeleted ? (
                  <button onClick={handleRestore} disabled={isRestoring}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm flex items-center gap-2 disabled:opacity-70"
                  >
                    {isRestoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                    Khôi phục
                  </button>
                ) : (
                  <>
                    <button onClick={() => { setIsUserModalOpen(false); setIsEditModalOpen(true); }}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm flex items-center gap-2"
                    ><Pencil className="h-4 w-4" />Chỉnh sửa</button>
                    <button onClick={() => { setIsUserModalOpen(false); setIsDeleteModalOpen(true); }}
                      className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition text-sm flex items-center gap-2"
                    ><Trash2 className="h-4 w-4" />Xóa</button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </Modal>

      {/* ══ MODAL XÁC NHẬN XÓA ══ */}
      <Modal open={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} maxWidth="max-w-md">
        {selectedUser && (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Xác nhận xóa user</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Bạn có chắc muốn xóa <span className="font-semibold text-foreground">{selectedUser.username}</span>?
                  Tài khoản sẽ bị ẩn nhưng có thể khôi phục sau.
                </p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-3">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-600">Hành động này sẽ vô hiệu hóa tài khoản người dùng ngay lập tức.</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting}
                className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
              >Hủy</button>
              <button onClick={confirmDelete} disabled={isDeleting}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[120px] justify-center"
              >
                {isDeleting ? <><Loader2 className="h-4 w-4 animate-spin" />Đang xóa...</> : <><Trash2 className="h-4 w-4" />Xác nhận xóa</>}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ══ MODAL CHỈNH SỬA ══ */}
      <Modal open={isEditModalOpen} onClose={() => setIsEditModalOpen(false)}>
        {selectedUser && (
          <>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h2 className="text-xl font-bold text-foreground">Chỉnh sửa user</h2>
                <p className="text-sm text-muted-foreground">@{selectedUser.username}</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-5" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Username" required error={editErrors.username}>
                  <input type="text" value={editForm.username} placeholder="Nhập username" className={inputClass(editErrors.username)}
                    onChange={(e) => { setEditForm(p => ({ ...p, username: e.target.value })); setEditErrors(p => ({ ...p, username: "" })); }}
                  />
                </Field>
                <Field label="Email" required error={editErrors.email}>
                  <input type="email" value={editForm.email} placeholder="example@email.com" className={inputClass(editErrors.email)}
                    onChange={(e) => { setEditForm(p => ({ ...p, email: e.target.value })); setEditErrors(p => ({ ...p, email: "" })); }}
                  />
                </Field>
                <Field label="Họ tên" required error={editErrors.fullName}>
                  <input type="text" value={editForm.fullName} placeholder="Nguyễn Văn A" className={inputClass(editErrors.fullName)}
                    onChange={(e) => { setEditForm(p => ({ ...p, fullName: e.target.value })); setEditErrors(p => ({ ...p, fullName: "" })); }}
                  />
                </Field>
                <Field label="Số điện thoại" error={editErrors.phoneNumber}>
                  <input type="tel" value={editForm.phoneNumber} placeholder="0901234567" className={inputClass(editErrors.phoneNumber)}
                    onChange={(e) => { setEditForm(p => ({ ...p, phoneNumber: e.target.value })); setEditErrors(p => ({ ...p, phoneNumber: "" })); }}
                  />
                </Field>
                <Field label="Vai trò" required>
                  <div className="flex gap-2">
                    {roleOptions.map(({ value, label, icon: Icon }) => (
                      <button key={value} type="button" onClick={() => setEditForm(p => ({ ...p, role: value }))}
                        className={cn("flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all",
                          editForm.role === value ? "border-primary bg-primary/10 text-primary" : "border-input bg-background text-muted-foreground hover:bg-muted"
                        )}
                      ><Icon className="h-3.5 w-3.5" />{label}</button>
                    ))}
                  </div>
                </Field>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button type="button" onClick={() => setIsEditModalOpen(false)} disabled={isSubmitting}
                  className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
                >Hủy</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[110px] justify-center"
                >
                  {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Đang lưu...</> : <><CheckCircle2 className="h-4 w-4" />Cập nhật</>}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      {/* ══ MODAL TẠO MỚI ══ */}
      <Modal open={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)}>
        <>
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-bold text-foreground">Tạo Người Dùng Mới</h2>
              <p className="text-sm text-muted-foreground">Điền đầy đủ thông tin bên dưới</p>
            </div>
            <button onClick={() => setIsCreateModalOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground"><X className="h-5 w-5" /></button>
          </div>
          <form onSubmit={handleCreateSubmit} className="p-6 space-y-5" noValidate>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Vai trò <span className="text-destructive">*</span></p>
              <div className="grid grid-cols-2 gap-2">
                {createRoleOptions.map(({ value, label, icon: Icon }) => (
                  <button key={value} type="button" onClick={() => setCreateForm(p => ({ ...p, role: value }))}
                    className={cn("flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-medium transition-all",
                      createForm.role === value ? "border-primary bg-primary/10 text-primary shadow-sm" : "border-input bg-background text-muted-foreground hover:bg-muted"
                    )}
                  ><Icon className="h-5 w-5" />{label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Username" required error={createErrors.username}>
                <input type="text" value={createForm.username} placeholder="Nhập username" className={inputClass(createErrors.username)}
                  onChange={(e) => { setCreateForm(p => ({ ...p, username: e.target.value })); setCreateErrors(p => ({ ...p, username: "" })); }}
                />
              </Field>
              <Field label="Họ tên" required error={createErrors.fullName}>
                <input type="text" value={createForm.fullName} placeholder="Nguyễn Văn A" className={inputClass(createErrors.fullName)}
                  onChange={(e) => { setCreateForm(p => ({ ...p, fullName: e.target.value })); setCreateErrors(p => ({ ...p, fullName: "" })); }}
                />
              </Field>
              <Field label="Email" required error={createErrors.email}>
                <input type="email" value={createForm.email} placeholder="example@email.com" className={inputClass(createErrors.email)}
                  onChange={(e) => { setCreateForm(p => ({ ...p, email: e.target.value })); setCreateErrors(p => ({ ...p, email: "" })); }}
                />
              </Field>
              <Field label="Số điện thoại" error={createErrors.phoneNumber}>
                <input type="tel" value={createForm.phoneNumber} placeholder="0901234567" className={inputClass(createErrors.phoneNumber)}
                  onChange={(e) => { setCreateForm(p => ({ ...p, phoneNumber: e.target.value })); setCreateErrors(p => ({ ...p, phoneNumber: "" })); }}
                />
              </Field>
              <Field label="Mật khẩu" required error={createErrors.password}>
                <PasswordInput value={createForm.password} placeholder="Tối thiểu 6 ký tự" error={createErrors.password}
                  onChange={(v) => { setCreateForm(p => ({ ...p, password: v })); setCreateErrors(p => ({ ...p, password: "" })); }}
                />
                <PasswordStrength password={createForm.password} />
              </Field>
              <Field label="Xác nhận mật khẩu" required error={createErrors.confirmPassword}>
                <PasswordInput value={createForm.confirmPassword} placeholder="Nhập lại mật khẩu" error={createErrors.confirmPassword}
                  onChange={(v) => { setCreateForm(p => ({ ...p, confirmPassword: v })); setCreateErrors(p => ({ ...p, confirmPassword: "" })); }}
                />
                {createForm.confirmPassword && createForm.password === createForm.confirmPassword && (
                  <p className="flex items-center gap-1 text-xs text-emerald-600 mt-1">
                    <CheckCircle2 className="h-3 w-3" />Mật khẩu khớp
                  </p>
                )}
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-border">
              <button type="button" onClick={() => setIsCreateModalOpen(false)} disabled={isSubmitting}
                className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
              >Hủy</button>
              <button type="submit" disabled={isSubmitting}
                className="px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[120px] justify-center"
              >
                {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Đang tạo...</> : <><UserPlus className="h-4 w-4" />Tạo Người Dùng</>}
              </button>
            </div>
          </form>
        </>
      </Modal>

      {/* ══ SUCCESS MODAL ══ */}
      <SuccessModal
        open={successModal.open}
        onClose={() => setSuccessModal(s => ({ ...s, open: false }))}
        title={successModal.title}
        description={successModal.description}
        type={successModal.type}
      />
    </AdminLayout>
  );
};

export default Users;
