import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showAdminCheckModal, setShowAdminCheckModal] = useState(false);
  const [adminCheckStatus, setAdminCheckStatus] = useState<'checking' | 'success' | 'error' | 'unauthorized'>('checking');
  const [adminCheckMessage, setAdminCheckMessage] = useState("");

  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!username || !password) {
      toast({
        title: "Đăng nhập thất bại",
        description: "Vui lòng nhập đầy đủ thông tin",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.post("/api/Auth/login", {
        username: username,
        password: password,
      });

      // ⚠️ Kiểm tra lại nếu backend trả khác cấu trúc
      const token = res.data?.token;

      if (!token) {
        throw new Error("Token không tồn tại");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("adminUsername", username);

      // Hiển thị modal kiểm tra quyền admin
      setShowAdminCheckModal(true);
      setAdminCheckStatus('checking');
      setAdminCheckMessage("Đang kiểm tra quyền truy cập admin...");

      // Kiểm tra quyền admin trước khi cho phép truy cập
      try {
        console.log("🔄 Kiểm tra quyền admin...");
        const adminCheckResponse = await api.get("/api/TestAuth/admin-only");
        console.log("✅ Quyền admin được xác nhận:", adminCheckResponse.data);

        setAdminCheckStatus('success');
        setAdminCheckMessage("Quyền admin được xác nhận! Đang chuyển hướng...");

        // Đợi 1.5 giây để user thấy thông báo thành công
        setTimeout(() => {
          setShowAdminCheckModal(false);
          toast({
            title: "Đăng nhập thành công",
            description: "Chào mừng đến với Parental Shield Admin",
          });
          navigate("/");
        }, 1500);
        
      } catch (adminError: any) {
        console.error("❌ Lỗi kiểm tra quyền admin:", adminError);
        
        // Xóa token và clear local storage nếu không có quyền admin
        localStorage.removeItem("token");
        localStorage.removeItem("isAuthenticated");
        localStorage.removeItem("adminUsername");
        
        if (adminError.response?.status === 403) {
          setAdminCheckStatus('unauthorized');
          setAdminCheckMessage("Tài khoản không có quyền truy cập Admin Portal");
        } else {
          setAdminCheckStatus('error');
          setAdminCheckMessage("Lỗi kiểm tra quyền admin. Vui lòng thử lại sau.");
        }
      }
    } catch (error: any) {
      toast({
        title: "Đăng nhập thất bại",
        description:
          error.response?.data?.message ||
          "Username hoặc mật khẩu không đúng",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-card p-10 shadow-elevated">
        <div className="flex flex-col items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl overflow-hidden bg-white shadow-lg">
            <img
              src="/logo.png"
              alt="Shield Family Admin"
              className="h-full w-full object-contain"
            />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-foreground">
            Shield Family Admin
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Đăng nhập để quản trị hệ thống Shield Family
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="password">Mật khẩu</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="remember"
              checked={rememberMe}
              onCheckedChange={(checked) =>
                setRememberMe(checked as boolean)
              }
            />
            <Label
              htmlFor="remember"
              className="text-sm font-normal text-muted-foreground"
            >
              Nhớ tôi
            </Label>
          </div>

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-primary to-primary-glow"
            disabled={isLoading}
          >
            {isLoading ? "Đăng nhập..." : "Đăng nhập"}
          </Button>

          <div className="text-center text-sm text-muted-foreground">
            Founded by GuardianTech
          </div>
        </form>
      </div>

      {/* Admin Check Modal */}
      {showAdminCheckModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="text-center">
              {/* Icon based on status */}
              {adminCheckStatus === 'checking' && (
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              )}
              {adminCheckStatus === 'success' && (
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              {adminCheckStatus === 'unauthorized' && (
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              )}
              {adminCheckStatus === 'error' && (
                <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
              )}

              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {adminCheckStatus === 'checking' && 'Đang kiểm tra quyền'}
                {adminCheckStatus === 'success' && 'Thành công'}
                {adminCheckStatus === 'unauthorized' && 'Truy cập bị từ chối'}
                {adminCheckStatus === 'error' && 'Lỗi kiểm tra'}
              </h3>

              <p className="text-gray-600 mb-4">
                {adminCheckMessage}
              </p>

              {/* Action buttons */}
              {(adminCheckStatus === 'unauthorized' || adminCheckStatus === 'error') && (
                <button
                  onClick={() => setShowAdminCheckModal(false)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Đóng
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;