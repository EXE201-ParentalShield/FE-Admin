import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  Search, Filter, Smartphone, Tablet, Laptop, Trash2, Eye,
  Loader2, Battery, HardDrive, X, Lock, Unlock, CheckCircle2,
  AlertCircle, RotateCcw, Plus, Pencil, ShieldCheck,
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  deviceService,
  type Device,
  type CreateDeviceRequest,
  type UpdateDeviceRequest,
} from "@/services/deviceService";

/* ============================================================
   STATUS MAP  (status: string từ API — "Active", "Offline", "Locked")
   0 = Offline | 1 = Active | 2 = Locked (dự phòng)
============================================================ */
const STATUS_LABEL: Record<string, string> = { "Active": "Hoạt động", "Offline": "Offline", "Locked": "Đã khóa", "Online": "Hoạt động", "1": "Hoạt động", "0": "Offline", "2": "Đã khóa" };
const getStatusLabel = (status: number | string, isLocked: boolean) =>
  isLocked ? "Đã khóa" : (STATUS_LABEL[String(status)] ?? String(status));

const getStatusStyle = (status: number | string, isLocked: boolean) => {
  if (isLocked) return "bg-orange-50 text-orange-700 border border-orange-200";
  if (status === "Active" || status === "Online" || status === 1) return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  return "bg-gray-100 text-gray-600 border border-gray-200";
};

const getStatusDot = (status: number | string, isLocked: boolean) => {
  if (isLocked) return "bg-orange-500";
  if (status === "Active" || status === "Online" || status === 1) return "bg-emerald-500";
  return "bg-gray-400";
};

const getDeviceIcon = (deviceType: string) => {
  switch (deviceType.toLowerCase()) {
    case "iphone": case "android": return Smartphone;
    case "ipad":   case "tablet":  return Tablet;
    default: return Laptop;
  }
};

const getBatteryColor = (level?: number) => {
  if (!level && level !== 0) return "text-muted-foreground";
  if (level > 50) return "text-emerald-600";
  if (level > 20) return "text-yellow-600";
  return "text-red-600";
};

const getBatteryBarColor = (level?: number) => {
  if (!level && level !== 0) return "bg-gray-300";
  if (level > 50) return "bg-emerald-500";
  if (level > 20) return "bg-yellow-500";
  return "bg-red-500";
};

const getStorageBarColor = (pct?: number) => {
  if (!pct && pct !== 0) return "bg-blue-400";
  if (pct > 80) return "bg-red-500";
  if (pct > 60) return "bg-yellow-500";
  return "bg-blue-500";
};

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "N/A";
  return (
    date.toLocaleDateString("vi-VN") +
    " " +
    date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  );
};

/* ============================================================
   ANIMATED MODAL WRAPPER
============================================================ */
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

/* ============================================================
   FEEDBACK MODAL
============================================================ */
type FeedbackType = "success" | "create" | "edit" | "lock" | "unlock" | "delete";

const FEEDBACK_CFG: Record<FeedbackType, {
  bg: string; border: string; iconBg: string; iconColor: string; pingColor: string;
  icon: React.ElementType; barColor: string; titleColor: string; descColor: string; btnClass: string;
}> = {
  create: {
    bg: "bg-emerald-50",  border: "border-emerald-200",
    iconBg: "bg-emerald-100", iconColor: "text-emerald-600", pingColor: "bg-emerald-200",
    icon: Plus,            barColor: "bg-emerald-500",
    titleColor: "text-emerald-900", descColor: "text-emerald-700",
    btnClass: "border-emerald-300 hover:bg-emerald-100 text-emerald-800",
  },
  success: {
    bg: "bg-emerald-50",  border: "border-emerald-200",
    iconBg: "bg-emerald-100", iconColor: "text-emerald-600", pingColor: "bg-emerald-200",
    icon: CheckCircle2,   barColor: "bg-emerald-500",
    titleColor: "text-emerald-900", descColor: "text-emerald-700",
    btnClass: "border-emerald-300 hover:bg-emerald-100 text-emerald-800",
  },
  edit: {
    bg: "bg-blue-50",     border: "border-blue-200",
    iconBg: "bg-blue-100", iconColor: "text-blue-600", pingColor: "bg-blue-200",
    icon: Pencil,          barColor: "bg-blue-500",
    titleColor: "text-blue-900",    descColor: "text-blue-700",
    btnClass: "border-blue-300 hover:bg-blue-100 text-blue-800",
  },
  lock: {
    bg: "bg-orange-50",   border: "border-orange-200",
    iconBg: "bg-orange-100", iconColor: "text-orange-600", pingColor: "bg-orange-200",
    icon: Lock,            barColor: "bg-orange-500",
    titleColor: "text-orange-900",  descColor: "text-orange-700",
    btnClass: "border-orange-300 hover:bg-orange-100 text-orange-800",
  },
  unlock: {
    bg: "bg-emerald-50",  border: "border-emerald-200",
    iconBg: "bg-emerald-100", iconColor: "text-emerald-600", pingColor: "bg-emerald-200",
    icon: Unlock,          barColor: "bg-emerald-500",
    titleColor: "text-emerald-900", descColor: "text-emerald-700",
    btnClass: "border-emerald-300 hover:bg-emerald-100 text-emerald-800",
  },
  delete: {
    bg: "bg-red-50",      border: "border-red-200",
    iconBg: "bg-red-100",  iconColor: "text-red-600", pingColor: "bg-red-200",
    icon: Trash2,          barColor: "bg-red-500",
    titleColor: "text-red-900",     descColor: "text-red-700",
    btnClass: "border-red-300 hover:bg-red-100 text-red-800",
  },
};

const FeedbackModal = ({
  open, onClose, title, description, type = "success",
}: {
  open: boolean; onClose: () => void; title: string; description?: string; type?: FeedbackType;
}) => {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, 2800);
    return () => clearTimeout(t);
  }, [open]);

  const cfg = FEEDBACK_CFG[type];
  const Icon = cfg.icon;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-xs">
      <div className={cn("rounded-2xl overflow-hidden border", cfg.bg, cfg.border)}>
        <div className="h-1 w-full bg-black/10 overflow-hidden">
          {open && (
            <div className={cn("h-full w-full origin-left", cfg.barColor)}
              style={{ animation: "fbshrink 2.8s linear forwards" }} />
          )}
        </div>
        <div className="px-7 pt-8 pb-7 flex flex-col items-center text-center gap-5">
          <div className="relative flex items-center justify-center w-20 h-20">
            <div className={cn("absolute inset-0 rounded-full animate-ping opacity-30", cfg.pingColor)} />
            <div className={cn("absolute inset-2 rounded-full animate-ping opacity-20", cfg.pingColor)}
              style={{ animationDelay: "150ms" }} />
            <div className={cn("relative h-16 w-16 rounded-full flex items-center justify-center shadow-md", cfg.iconBg)}>
              <Icon className={cn("h-8 w-8", cfg.iconColor)} strokeWidth={2} />
            </div>
          </div>
          <div className="space-y-1.5">
            <h3 className={cn("text-lg font-bold tracking-tight", cfg.titleColor)}>{title}</h3>
            {description && <p className={cn("text-sm leading-relaxed", cfg.descColor)}>{description}</p>}
          </div>
          <button onClick={onClose}
            className={cn("px-6 py-2 rounded-xl text-sm font-medium border transition-colors bg-white/70", cfg.btnClass)}
          >Đóng</button>
        </div>
      </div>
      <style>{`@keyframes fbshrink { from { transform:scaleX(1); } to { transform:scaleX(0); } }`}</style>
    </Modal>
  );
};

/* ============================================================
   FIELD COMPONENT
============================================================ */
const Field = ({ label, required, error, children }: {
  label: string; required?: boolean; error?: string; children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-foreground">
      {label}{required && <span className="text-destructive ml-0.5">*</span>}
    </label>
    {children}
    {error && (
      <p className="flex items-center gap-1 text-xs text-destructive">
        <AlertCircle className="h-3 w-3 shrink-0" />{error}
      </p>
    )}
  </div>
);

const inputCls = (err?: string) => cn(
  "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground text-sm transition-colors",
  err ? "border-destructive focus:ring-destructive/30" : "border-input"
);

/* ============================================================
   DEVICE FORM (dùng chung cho Create & Edit)
============================================================ */
type DeviceFormData = {
  parentId: string;
  username: string;
  password: string;
  childName: string;
  deviceUniqueId: string;
  deviceName: string;
  deviceType: string;
  osVersion: string;
  status: string;
  isLocked: boolean;
};

// ✅ FIX 1: Dùng Record<keyof DeviceFormData, string> thay vì Partial<DeviceFormData>
type DeviceFormErrors = Partial<Record<keyof DeviceFormData, string>>;

const EMPTY_FORM: DeviceFormData = {
  parentId: "", username: "", password: "", childName: "",
  deviceUniqueId: "", deviceName: "", deviceType: "Android",
  osVersion: "", status: "Active", isLocked: false,
};

const DEVICE_TYPES = ["Android", "iPhone", "iPad", "Tablet", "Laptop", "Other"];

/* ============================================================
   MAIN COMPONENT
============================================================ */
const Devices = () => {
  const [searchTerm, setSearchTerm]   = useState("");
  const [devices, setDevices]         = useState<Device[]>([]);
  const [isLoading, setIsLoading]     = useState(false);

  // modals
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isDetailOpen,   setIsDetailOpen]   = useState(false);
  const [isCreateOpen,   setIsCreateOpen]   = useState(false);
  const [isEditOpen,     setIsEditOpen]     = useState(false);
  const [isDeleteOpen,   setIsDeleteOpen]   = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState<Device | null>(null);

  // loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting,   setIsDeleting]   = useState(false);
  const [lockingId,    setLockingId]    = useState<number | null>(null);

  // forms
  const [createForm, setCreateForm] = useState<DeviceFormData>(EMPTY_FORM);
  const [editForm,   setEditForm]   = useState<DeviceFormData>(EMPTY_FORM);

  // ✅ FIX 1: Sửa type của errors state
  const [createErrors, setCreateErrors] = useState<DeviceFormErrors>({});
  const [editErrors,   setEditErrors]   = useState<DeviceFormErrors>({});

  // feedback
  const [feedback, setFeedback] = useState<{
    open: boolean; title: string; description: string; type: FeedbackType;
  }>({ open: false, title: "", description: "", type: "success" });

  const showFeedback = (title: string, description: string, type: FeedbackType = "success") =>
    setFeedback({ open: true, title, description, type });

  const { toast } = useToast();

  /* ── Fetch ── */
  useEffect(() => { fetchDevices(); }, []);

  const fetchDevices = async () => {
    setIsLoading(true);
    try {
      const data = await deviceService.getDevices();
      setDevices(data);
    } catch (error: any) {
      toast({
        title: "Lỗi tải dữ liệu",
        description: error.response?.data?.message ?? "Không thể tải danh sách thiết bị.",
        variant: "destructive",
      });
    } finally { setIsLoading(false); }
  };

  /* ── Validation ── */
  const validateForm = (form: DeviceFormData, isCreate: boolean): DeviceFormErrors => {
    const errs: DeviceFormErrors = {};
    if (!form.deviceName.trim())     errs.deviceName     = "Tên thiết bị không được để trống";
    if (!form.deviceUniqueId.trim()) errs.deviceUniqueId = "Device Unique ID không được để trống";
    if (!form.deviceType.trim())     errs.deviceType     = "Loại thiết bị không được để trống";
    if (!form.childName.trim())      errs.childName      = "Tên trẻ không được để trống";
    if (!form.username.trim())       errs.username       = "Username không được để trống";
    if (isCreate && !form.password.trim()) errs.password = "Mật khẩu không được để trống";
    if (isCreate && (!form.parentId.toString().trim() || isNaN(Number(form.parentId))))
      errs.parentId = "Parent ID phải là số hợp lệ";
    return errs;
  };

  /* ── Create ── */
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateForm(createForm, true);
    if (Object.keys(errs).length) { setCreateErrors(errs); return; }
    setIsSubmitting(true);
    try {
      const payload: CreateDeviceRequest = {
        parentId:       Number(createForm.parentId),
        username:       createForm.username,
        password:       createForm.password,
        childName:      createForm.childName,
        deviceUniqueId: createForm.deviceUniqueId,
        deviceName:     createForm.deviceName,
        deviceType:     createForm.deviceType,
        osVersion:      createForm.osVersion,
        status:         createForm.status === "Active" ? 1 : 0,
        isLocked:       createForm.isLocked,
      };
      await deviceService.createDevice(payload);
      await fetchDevices();
      setIsCreateOpen(false);
      setCreateForm(EMPTY_FORM);
      setCreateErrors({});
      showFeedback("Tạo thiết bị thành công!", `${createForm.deviceName} đã được thêm vào hệ thống.`, "create");
    } catch (error: any) {
      toast({
        title: "Lỗi tạo thiết bị",
        description: error.response?.data?.message ?? "Không thể tạo thiết bị.",
        variant: "destructive",
      });
    } finally { setIsSubmitting(false); }
  };

  /* ── Edit ── */
  const openEdit = (device: Device) => {
    setSelectedDevice(device);
    setEditForm({
      parentId:       "",
      username:       "",
      password:       "",
      childName:      "",
      deviceUniqueId: device.deviceUniqueId,
      deviceName:     device.deviceName,
      deviceType:     device.deviceType,
      osVersion:      "",
      status:         String(device.status),
      isLocked:       device.isLocked,
    });
    setEditErrors({});
    setIsDetailOpen(false);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevice) return;
    const errs = validateForm(editForm, false);
    if (Object.keys(errs).length) { setEditErrors(errs); return; }
    setIsSubmitting(true);
    try {
      const payload: UpdateDeviceRequest = {
        parentId:       Number(editForm.parentId) || 0,
        username:       editForm.username,
        password:       editForm.password,
        childName:      editForm.childName,
        deviceUniqueId: editForm.deviceUniqueId,
        deviceName:     editForm.deviceName,
        deviceType:     editForm.deviceType,
        osVersion:      editForm.osVersion,
        status:         editForm.status === "Active" ? 1 : 0,
        isLocked:       editForm.isLocked,
      };
      const updated = await deviceService.updateDevice(selectedDevice.deviceId, payload);
      setDevices(prev => prev.map(d => d.deviceId === updated.deviceId ? updated : d));
      setIsEditOpen(false);
      setSelectedDevice(null);
      showFeedback("Cập nhật thành công!", `${editForm.deviceName} đã được cập nhật.`, "edit");
    } catch (error: any) {
      toast({
        title: "Lỗi cập nhật",
        description: error.response?.data?.message ?? "Không thể cập nhật thiết bị.",
        variant: "destructive",
      });
    } finally { setIsSubmitting(false); }
  };

  /* ── Lock / Unlock ── */
  const handleLock = async (device: Device) => {
    setLockingId(device.deviceId);
    try {
      const lockMsg = await deviceService.lockDevice(device.deviceId, "Blocked by admin");
      // ✅ FIX 2: Ép kiểu updated thành Device, status là number (0=Offline, 1=Active, 2=Locked)
      const updated: Device = { ...device, isLocked: true, status: 2 };
      setDevices(prev => prev.map(d => d.deviceId === device.deviceId ? updated : d));
      if (selectedDevice?.deviceId === device.deviceId) setSelectedDevice(updated);
      showFeedback("Đã khóa thiết bị!", lockMsg || `${device.deviceName} đã bị khóa thành công.`, "lock");
    } catch (error: any) {
      toast({ title: "Lỗi khóa thiết bị", description: error.response?.data?.message ?? "Không thể khóa.", variant: "destructive" });
    } finally { setLockingId(null); }
  };

  const handleUnlock = async (device: Device) => {
    setLockingId(device.deviceId);
    try {
      const unlockMsg = await deviceService.unlockDevice(device.deviceId);
      // ✅ FIX 2: Ép kiểu updated thành Device, status là number (0=Offline, 1=Active, 2=Locked)
      const updated: Device = { ...device, isLocked: false, status: 1 };
      setDevices(prev => prev.map(d => d.deviceId === device.deviceId ? updated : d));
      if (selectedDevice?.deviceId === device.deviceId) setSelectedDevice(updated);
      showFeedback("Đã mở khóa thiết bị!", unlockMsg || `${device.deviceName} đã được kích hoạt lại.`, "unlock");
    } catch (error: any) {
      toast({ title: "Lỗi mở khóa", description: error.response?.data?.message ?? "Không thể mở khóa.", variant: "destructive" });
    } finally { setLockingId(null); }
  };

  /* ── Delete ── */
  const openDelete = (device: Device) => {
    setDeviceToDelete(device);
    setIsDetailOpen(false);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deviceToDelete) return;
    setIsDeleting(true);
    const name = deviceToDelete.deviceName;
    try {
      const deleteMsg = await deviceService.deleteDevice(deviceToDelete.deviceId);
      setDevices(prev => prev.filter(d => d.deviceId !== deviceToDelete.deviceId));
      setIsDeleteOpen(false);
      setDeviceToDelete(null);
      showFeedback("Đã xóa thiết bị!", deleteMsg || `${name} đã được xóa khỏi hệ thống.`, "delete");
    } catch (error: any) {
      toast({ title: "Lỗi xóa", description: error.response?.data?.message ?? "Không thể xóa.", variant: "destructive" });
    } finally { setIsDeleting(false); }
  };

  const filteredDevices = devices.filter(d =>
    d.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.deviceUniqueId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.deviceType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [page, setPage] = useState(1);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredDevices.length / pageSize));
  const pageStartIndex = (page - 1) * pageSize;
  const paginatedDevices = filteredDevices.slice(pageStartIndex, pageStartIndex + pageSize);

  useEffect(() => { setPage(1); }, [searchTerm]);
  useEffect(() => {
    const tp = Math.max(1, Math.ceil(filteredDevices.length / pageSize));
    if (page > tp) setPage(tp);
  }, [filteredDevices.length]);

  /* ── Form helpers ── */
  const setC = (field: keyof DeviceFormData, value: any) => {
    setCreateForm(p => ({ ...p, [field]: value }));
    setCreateErrors(p => ({ ...p, [field]: undefined }));
  };
  const setE = (field: keyof DeviceFormData, value: any) => {
    setEditForm(p => ({ ...p, [field]: value }));
    setEditErrors(p => ({ ...p, [field]: undefined }));
  };

  /* ============================================================
     RENDER
  ============================================================ */
  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Quản lý Thiết bị</h1>
            <p className="text-muted-foreground mt-1 text-sm">Quản lý và theo dõi tất cả thiết bị được kết nối</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchDevices}
              className="flex items-center gap-2 px-4 py-2.5 border border-input rounded-xl hover:bg-muted transition text-sm text-foreground"
            >
              <RotateCcw className="h-4 w-4" />Làm mới
            </button>
            <button onClick={() => { setCreateForm(EMPTY_FORM); setCreateErrors({}); setIsCreateOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition text-sm font-medium shadow-sm"
            >
              <Plus className="h-4 w-4" />Thêm thiết bị
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="bg-card p-3 rounded-xl shadow-sm border border-border">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input type="text" placeholder="Tìm kiếm tên thiết bị, ID, loại..."
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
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
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 gap-3 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Đang tải thiết bị...</span>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="h-16 w-16 rounded-2xl bg-muted/60 flex items-center justify-center">
                <Smartphone className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                {searchTerm ? "Không tìm thấy thiết bị phù hợp." : "Chưa có thiết bị nào được kết nối."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/60 border-b border-border">
                  <tr>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Thiết bị</th>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Loại</th>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tình trạng</th>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Lần cuối online</th>
                    <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trạng thái</th>
                    <th className="text-center p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedDevices.map(device => {
                    const DevIcon = getDeviceIcon(device.deviceType);
                    return (
                      <tr key={device.deviceId} className="hover:bg-muted/40 transition-colors group">
                        {/* Thiết bị */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("h-9 w-9 rounded-full flex items-center justify-center shrink-0",
                              device.isLocked ? "bg-orange-100" : "bg-primary/10"
                            )}>
                              <DevIcon className={cn("h-4 w-4", device.isLocked ? "text-orange-600" : "text-primary")} />
                            </div>
                            <div>
                              <p className="font-medium text-foreground leading-tight">{device.deviceName}</p>
                              <p className="text-xs text-muted-foreground font-mono">#{device.deviceId}</p>
                            </div>
                          </div>
                        </td>
                        {/* Loại */}
                        <td className="p-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-muted text-muted-foreground border border-border">
                            {device.deviceType}
                          </span>
                        </td>
                        {/* Tình trạng */}
                        <td className="p-4">
                          <div className="space-y-1">
                            {device.batteryLevel !== undefined && (
                              <div className={cn("flex items-center gap-1.5 text-xs font-medium", getBatteryColor(device.batteryLevel))}>
                                <Battery className="h-3 w-3" />{device.batteryLevel}%
                              </div>
                            )}
                            {device.storageUsage !== undefined && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <HardDrive className="h-3 w-3" />{device.storageUsage}%
                              </div>
                            )}
                            {device.batteryLevel === undefined && device.storageUsage === undefined && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>
                        {/* Lần cuối */}
                        <td className="p-4">
                          <p className="text-sm text-muted-foreground">{formatDate(device.lastHeartbeat)}</p>
                        </td>
                        {/* Trạng thái */}
                        <td className="p-4 text-center">
                          <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                            getStatusStyle(device.status, device.isLocked)
                          )}>
                            <span className={cn("h-1.5 w-1.5 rounded-full", getStatusDot(device.status, device.isLocked))} />
                            {getStatusLabel(device.status, device.isLocked)}
                          </span>
                        </td>
                        {/* Hành động */}
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setSelectedDevice(device); setIsDetailOpen(true); }}
                              className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground hover:text-foreground" title="Chi tiết"
                            ><Eye className="h-4 w-4" /></button>

                            <button onClick={() => openEdit(device)}
                              className="p-2 hover:bg-blue-100 rounded-lg transition text-muted-foreground hover:text-blue-600" title="Chỉnh sửa"
                            ><Pencil className="h-4 w-4" /></button>

                            

                            <button onClick={() => openDelete(device)}
                              className="p-2 hover:bg-red-100 rounded-lg transition text-muted-foreground hover:text-red-600" title="Xóa"
                            ><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isLoading && filteredDevices.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Hiển thị {paginatedDevices.length} / {filteredDevices.length} thiết bị
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className={cn("px-3 py-1.5 border rounded-lg text-sm transition",
                  page === 1 ? "border-input text-muted-foreground opacity-60" : "border-input hover:bg-muted text-foreground"
                )}
              >
                Trước
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={cn("px-3 py-1.5 border rounded-lg text-sm transition",
                    page === n ? "bg-primary text-primary-foreground border-primary" : "border-input hover:bg-muted text-foreground"
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className={cn("px-3 py-1.5 border rounded-lg text-sm transition",
                  page === totalPages ? "border-input text-muted-foreground opacity-60" : "border-input hover:bg-muted text-foreground"
                )}
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════
          MODAL CHI TIẾT
      ══════════════════════════════════════════ */}
      <Modal open={isDetailOpen} onClose={() => setIsDetailOpen(false)}>
        {selectedDevice && (() => {
          const DevIcon = getDeviceIcon(selectedDevice.deviceType);
          return (
            <>
              <div className="flex items-center justify-between p-6 border-b border-border">
                <div className="flex items-center gap-4">
                  <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center",
                    selectedDevice.isLocked ? "bg-orange-100" : "bg-primary/10"
                  )}>
                    <DevIcon className={cn("h-6 w-6", selectedDevice.isLocked ? "text-orange-600" : "text-primary")} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">{selectedDevice.deviceName}</h2>
                    <p className="text-xs text-muted-foreground font-mono">UID: {selectedDevice.deviceUniqueId}</p>
                  </div>
                </div>
                <button onClick={() => setIsDetailOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Info */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Thông tin thiết bị</h3>
                    <div className="space-y-3">
                      {[
                        { label: "Tên thiết bị",  value: selectedDevice.deviceName },
                        { label: "Loại",           value: selectedDevice.deviceType },
                        { label: "Device ID",      value: `#${selectedDevice.deviceId}` },
                        { label: "Unique ID",      value: selectedDevice.deviceUniqueId },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-muted/40 rounded-lg px-3 py-2.5">
                          <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                          <p className="text-sm font-medium text-foreground font-mono">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trạng thái & Tình trạng</h3>
                    <div className="space-y-3">
                      {/* Status badge */}
                      <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                        <p className="text-xs text-muted-foreground mb-1">Trạng thái</p>
                        <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                          getStatusStyle(selectedDevice.status, selectedDevice.isLocked)
                        )}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", getStatusDot(selectedDevice.status, selectedDevice.isLocked))} />
                          {getStatusLabel(selectedDevice.status, selectedDevice.isLocked)}
                        </span>
                      </div>

                      {/* Battery */}
                      {selectedDevice.batteryLevel !== undefined && (
                        <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                          <p className="text-xs text-muted-foreground mb-1">Pin</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full", getBatteryBarColor(selectedDevice.batteryLevel))}
                                style={{ width: `${selectedDevice.batteryLevel}%` }} />
                            </div>
                            <span className={cn("text-xs font-semibold", getBatteryColor(selectedDevice.batteryLevel))}>
                              {selectedDevice.batteryLevel}%
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Storage */}
                      {selectedDevice.storageUsage !== undefined && (
                        <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                          <p className="text-xs text-muted-foreground mb-1">Bộ nhớ đã dùng</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full", getStorageBarColor(selectedDevice.storageUsage))}
                                style={{ width: `${selectedDevice.storageUsage}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-muted-foreground">{selectedDevice.storageUsage}%</span>
                          </div>
                        </div>
                      )}

                      {/* Last heartbeat */}
                      <div className="bg-muted/40 rounded-lg px-3 py-2.5">
                        <p className="text-xs text-muted-foreground mb-0.5">Lần cuối online</p>
                        <p className="text-sm font-medium text-foreground">{formatDate(selectedDevice.lastHeartbeat)}</p>
                      </div>

                      {/* Lock reason */}
                      {selectedDevice.isLocked && selectedDevice.lockReason && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2.5">
                          <p className="text-xs text-orange-600 mb-0.5">Lý do khóa</p>
                          <p className="text-sm font-medium text-orange-800">{selectedDevice.lockReason}</p>
                          {selectedDevice.lockedAt && (
                            <p className="text-xs text-orange-500 mt-0.5">Khóa lúc: {formatDate(selectedDevice.lockedAt)}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-border">
                  <button onClick={() => setIsDetailOpen(false)} className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground">Đóng</button>
                  <button onClick={() => openEdit(selectedDevice)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm flex items-center gap-2"
                  ><Pencil className="h-4 w-4" />Chỉnh sửa</button>

                  {selectedDevice.isLocked ? (
                    <button onClick={() => handleUnlock(selectedDevice)} disabled={lockingId === selectedDevice.deviceId}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm flex items-center gap-2 disabled:opacity-70"
                    >
                      {lockingId === selectedDevice.deviceId
                        ? <><Loader2 className="h-4 w-4 animate-spin" />Đang mở...</>
                        : <><Unlock className="h-4 w-4" />Mở khóa</>}
                    </button>
                  ) : (
                    <button onClick={() => handleLock(selectedDevice)} disabled={lockingId === selectedDevice.deviceId}
                      className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition text-sm flex items-center gap-2 disabled:opacity-70"
                    >
                      {lockingId === selectedDevice.deviceId
                        ? <><Loader2 className="h-4 w-4 animate-spin" />Đang khóa...</>
                        : <><Lock className="h-4 w-4" />Khóa</>}
                    </button>
                  )}

                  <button onClick={() => openDelete(selectedDevice)}
                    className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition text-sm flex items-center gap-2"
                  ><Trash2 className="h-4 w-4" />Xóa</button>
                </div>
              </div>
            </>
          );
        })()}
      </Modal>

      {/* ══════════════════════════════════════════
          MODAL TẠO MỚI
      ══════════════════════════════════════════ */}
      <Modal open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <>
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-bold text-foreground">Thêm thiết bị mới</h2>
              <p className="text-sm text-muted-foreground">Điền đầy đủ thông tin bên dưới</p>
            </div>
            <button onClick={() => setIsCreateOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground"><X className="h-5 w-5" /></button>
          </div>

          <form onSubmit={handleCreateSubmit} className="p-6 space-y-5" noValidate>
            {/* Device type picker */}
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Loại thiết bị <span className="text-destructive">*</span></p>
              <div className="grid grid-cols-3 gap-2">
                {DEVICE_TYPES.map(type => {
                  const Icon = getDeviceIcon(type);
                  return (
                    <button key={type} type="button" onClick={() => setC("deviceType", type)}
                      className={cn("flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium transition-all",
                        createForm.deviceType === type
                          ? "border-primary bg-primary/10 text-primary shadow-sm"
                          : "border-input text-muted-foreground hover:bg-muted"
                      )}
                    ><Icon className="h-5 w-5" />{type}</button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Tên thiết bị" required error={createErrors.deviceName}>
                <input type="text" value={createForm.deviceName} placeholder="VD: iPhone của Bé Nam"
                  onChange={e => setC("deviceName", e.target.value)} className={inputCls(createErrors.deviceName)} />
              </Field>
              <Field label="Device Unique ID" required error={createErrors.deviceUniqueId}>
                <input type="text" value={createForm.deviceUniqueId} placeholder="IMEI / UUID"
                  onChange={e => setC("deviceUniqueId", e.target.value)} className={inputCls(createErrors.deviceUniqueId)} />
              </Field>
              <Field label="Tên trẻ" required error={createErrors.childName}>
                <input type="text" value={createForm.childName} placeholder="VD: Nguyễn Văn B"
                  onChange={e => setC("childName", e.target.value)} className={inputCls(createErrors.childName)} />
              </Field>
              <Field label="Parent ID" required error={createErrors.parentId}>
                <input type="number" value={createForm.parentId} placeholder="ID phụ huynh"
                  onChange={e => setC("parentId", e.target.value)} className={inputCls(createErrors.parentId)} />
              </Field>
              <Field label="Username" required error={createErrors.username}>
                <input type="text" value={createForm.username} placeholder="Tên đăng nhập"
                  onChange={e => setC("username", e.target.value)} className={inputCls(createErrors.username)} />
              </Field>
              <Field label="Mật khẩu" required error={createErrors.password}>
                <input type="password" value={createForm.password} placeholder="Mật khẩu"
                  onChange={e => setC("password", e.target.value)} className={inputCls(createErrors.password)} />
              </Field>
              <Field label="OS Version">
                <input type="text" value={createForm.osVersion} placeholder="VD: Android 13 / iOS 17"
                  onChange={e => setC("osVersion", e.target.value)} className={inputCls()} />
              </Field>
              <Field label="Trạng thái">
                <select value={createForm.status} onChange={e => setC("status", e.target.value)} className={inputCls()}>
                  <option value="Active">Hoạt động</option>
                  <option value="Offline">Offline</option>
                </select>
              </Field>
            </div>

            {/* Locked toggle */}
            <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-xl">
              <ShieldCheck className="h-5 w-5 text-muted-foreground shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Khóa ngay khi tạo</p>
                <p className="text-xs text-muted-foreground">Thiết bị sẽ bị khóa ngay sau khi được thêm</p>
              </div>
              <button type="button" onClick={() => setC("isLocked", !createForm.isLocked)}
                className={cn("relative inline-flex h-6 w-11 rounded-full transition-colors",
                  createForm.isLocked ? "bg-orange-500" : "bg-muted border border-input"
                )}
              >
                <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                  createForm.isLocked ? "translate-x-5" : "translate-x-0"
                )} />
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border">
              <button type="button" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}
                className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
              >Hủy</button>
              <button type="submit" disabled={isSubmitting}
                className="px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[130px] justify-center"
              >
                {isSubmitting
                  ? <><Loader2 className="h-4 w-4 animate-spin" />Đang tạo...</>
                  : <><Plus className="h-4 w-4" />Thêm thiết bị</>}
              </button>
            </div>
          </form>
        </>
      </Modal>

      {/* ══════════════════════════════════════════
          MODAL CHỈNH SỬA
      ══════════════════════════════════════════ */}
      <Modal open={isEditOpen} onClose={() => setIsEditOpen(false)}>
        {selectedDevice && (
          <>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h2 className="text-xl font-bold text-foreground">Chỉnh sửa thiết bị</h2>
                <p className="text-sm text-muted-foreground">{selectedDevice.deviceName}</p>
              </div>
              <button onClick={() => setIsEditOpen(false)} className="p-2 hover:bg-muted rounded-lg transition text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-5" noValidate>
              {/* Device type picker */}
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Loại thiết bị <span className="text-destructive">*</span></p>
                <div className="grid grid-cols-3 gap-2">
                  {DEVICE_TYPES.map(type => {
                    const Icon = getDeviceIcon(type);
                    return (
                      <button key={type} type="button" onClick={() => setE("deviceType", type)}
                        className={cn("flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium transition-all",
                          editForm.deviceType === type
                            ? "border-primary bg-primary/10 text-primary shadow-sm"
                            : "border-input text-muted-foreground hover:bg-muted"
                        )}
                      ><Icon className="h-5 w-5" />{type}</button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Tên thiết bị" required error={editErrors.deviceName}>
                  <input type="text" value={editForm.deviceName} placeholder="Tên thiết bị"
                    onChange={e => setE("deviceName", e.target.value)} className={inputCls(editErrors.deviceName)} />
                </Field>
                <Field label="Device Unique ID" required error={editErrors.deviceUniqueId}>
                  <input type="text" value={editForm.deviceUniqueId} placeholder="IMEI / UUID"
                    onChange={e => setE("deviceUniqueId", e.target.value)} className={inputCls(editErrors.deviceUniqueId)} />
                </Field>
                <Field label="Tên trẻ" required error={editErrors.childName}>
                  <input type="text" value={editForm.childName} placeholder="Tên trẻ"
                    onChange={e => setE("childName", e.target.value)} className={inputCls(editErrors.childName)} />
                </Field>
                <Field label="Parent ID" required error={editErrors.parentId}>
                  <input type="number" value={editForm.parentId} placeholder="ID phụ huynh"
                    onChange={e => setE("parentId", e.target.value)} className={inputCls(editErrors.parentId)} />
                </Field>
                <Field label="Username" required error={editErrors.username}>
                  <input type="text" value={editForm.username} placeholder="Username"
                    onChange={e => setE("username", e.target.value)} className={inputCls(editErrors.username)} />
                </Field>
                <Field label="Mật khẩu mới (để trống nếu không đổi)">
                  <input type="password" value={editForm.password} placeholder="Mật khẩu mới"
                    onChange={e => setE("password", e.target.value)} className={inputCls()} />
                </Field>
                <Field label="OS Version">
                  <input type="text" value={editForm.osVersion} placeholder="VD: iOS 17"
                    onChange={e => setE("osVersion", e.target.value)} className={inputCls()} />
                </Field>
                <Field label="Trạng thái">
                  <select value={editForm.status} onChange={e => setE("status", e.target.value)} className={inputCls()}>
                    <option value="Active">Hoạt động</option>
                    <option value="Offline">Offline</option>
                  </select>
                </Field>
              </div>

              {/* Locked toggle */}
              <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-xl">
                <ShieldCheck className="h-5 w-5 text-muted-foreground shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">Trạng thái khóa</p>
                  <p className="text-xs text-muted-foreground">Bật để khóa thiết bị này</p>
                </div>
                <button type="button" onClick={() => setE("isLocked", !editForm.isLocked)}
                  className={cn("relative inline-flex h-6 w-11 rounded-full transition-colors",
                    editForm.isLocked ? "bg-orange-500" : "bg-muted border border-input"
                  )}
                >
                  <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                    editForm.isLocked ? "translate-x-5" : "translate-x-0"
                  )} />
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button type="button" onClick={() => setIsEditOpen(false)} disabled={isSubmitting}
                  className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
                >Hủy</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[120px] justify-center"
                >
                  {isSubmitting
                    ? <><Loader2 className="h-4 w-4 animate-spin" />Đang lưu...</>
                    : <><CheckCircle2 className="h-4 w-4" />Cập nhật</>}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      {/* ══════════════════════════════════════════
          MODAL XÁC NHẬN XÓA
      ══════════════════════════════════════════ */}
      <Modal open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} maxWidth="max-w-md">
        {deviceToDelete && (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Xác nhận xóa thiết bị</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Bạn có chắc muốn xóa <span className="font-semibold text-foreground">{deviceToDelete.deviceName}</span>?
                  Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-3">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-600">Thiết bị sẽ bị xóa vĩnh viễn khỏi hệ thống.</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsDeleteOpen(false)} disabled={isDeleting}
                className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition text-sm text-foreground disabled:opacity-50"
              >Hủy</button>
              <button onClick={confirmDelete} disabled={isDeleting}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition text-sm flex items-center gap-2 disabled:opacity-70 min-w-[130px] justify-center"
              >
                {isDeleting
                  ? <><Loader2 className="h-4 w-4 animate-spin" />Đang xóa...</>
                  : <><Trash2 className="h-4 w-4" />Xác nhận xóa</>}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ══════════════════════════════════════════
          FEEDBACK MODAL
      ══════════════════════════════════════════ */}
      <FeedbackModal
        open={feedback.open}
        onClose={() => setFeedback(s => ({ ...s, open: false }))}
        title={feedback.title}
        description={feedback.description}
        type={feedback.type}
      />
    </AdminLayout>
  );
};

export default Devices;
