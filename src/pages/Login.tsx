import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Đăng nhập thất bại",
        description: "Email không đúng định dạng",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Validate password length (minimum 6 characters)
    if (password.length < 6) {
      toast({
        title: "Đăng nhập thất bại",
        description: "Mật khẩu phải có ít nhất 6 ký tự",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Simulate API call
    setTimeout(() => {
      // Mock JWT token
      const mockToken = "mock-jwt-token-" + Date.now();
      localStorage.setItem("token", mockToken);
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("adminEmail", email);
      
      toast({
        title: "Đăng nhập thành công",
        description: "Chào mừng đến với Parental Shield",
      });
      
      navigate("/");
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-card p-10 shadow-elevated">
        <div className="flex flex-col items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl overflow-hidden bg-white shadow-lg">
            <img src="/logo.png" alt="Shield Family Admin" className="h-full w-full object-contain" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-foreground">Shield Family Admin</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Đăng nhập để quản trị hệ thống Shield Family
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shieldmykiddo.com"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="password">Mật khẩu</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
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
              onCheckedChange={(checked) => setRememberMe(checked as boolean)}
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
    </div>
  );
};

export default Login;
