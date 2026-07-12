import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useAdminLogin } from "@/api-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Mail, Lock, Loader2 } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { setToken } = useAuth();
  const [, setLocation] = useLocation();

  const login = useAdminLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate(
      { data: { email, password } },
      {
        onSuccess: (data) => {
          setToken(data.token);
          toast.success("Welcome back");
          setLocation("/dashboard");
        },
        onError: (err) => {
          toast.error(err.data?.error || "Invalid credentials");
        },
      }
    );
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "linear-gradient(145deg, #ffffff 0%, #f5f0fc 45%, #ede0f8 100%)" }}
    >
      {/* Soft purple blobs */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "-80px",
          right: "-80px",
          width: "340px",
          height: "340px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(155,127,199,0.18) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: "-60px",
          left: "-60px",
          width: "280px",
          height: "280px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(196,174,237,0.22) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10 gap-4">
          <div
            className="h-28 w-28 rounded-full flex items-center justify-center shadow-lg"
            style={{ background: "linear-gradient(145deg, #f5f0fc 0%, #ede0f8 100%)", border: "2px solid rgba(155,127,199,0.25)" }}
          >
            <img
              src="/admin/logo-icon.png"
              alt="El Super Mama"
              className="h-20 w-20 object-contain"
              style={{ filter: "invert(40%) sepia(30%) saturate(600%) hue-rotate(240deg)" }}
            />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight" style={{ color: "#4f3870" }}>
              El Super Mama
            </h1>
            <p className="text-sm mt-1 font-medium tracking-wide uppercase" style={{ color: "#9b7fc7" }}>
              Admin Portal
            </p>
          </div>
        </div>

        {/* White card */}
        <div
          className="rounded-3xl p-8 shadow-xl"
          style={{
            background: "#ffffff",
            border: "1.5px solid rgba(155,127,199,0.2)",
          }}
        >
          <p className="text-sm text-center mb-6" style={{ color: "#9b7fc7" }}>
            Enter your credentials to access the hub
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label
                className="text-sm font-semibold flex items-center gap-2"
                style={{ color: "#4f3870" }}
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </label>
              <Input
                type="email"
                placeholder="admin@elsupermama.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 rounded-xl"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                className="text-sm font-semibold flex items-center gap-2"
                style={{ color: "#4f3870" }}
              >
                <Lock className="h-3.5 w-3.5" />
                Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 rounded-xl"
              />
            </div>

            <Button
              type="submit"
              disabled={login.isPending}
              className="w-full h-12 mt-2 rounded-xl font-semibold text-base shadow-md text-white"
              style={{ background: "linear-gradient(135deg, #9b7fc7 0%, #7b5ea7 100%)" }}
            >
              {login.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Authenticating...
                </span>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs mt-8" style={{ color: "#c4aeed" }}>
          El Super Mama © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
