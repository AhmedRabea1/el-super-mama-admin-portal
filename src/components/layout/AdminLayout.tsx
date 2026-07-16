import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  Activity,
  Dumbbell,
  BookOpen,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { useAdminLogout } from "@/api-client";
import { EnvBanner } from "./EnvBanner";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Users", href: "/users", icon: Users },
  { name: "Subscriptions", href: "/subscriptions", icon: Activity },
  { name: "Transactions", href: "/transactions", icon: CreditCard },
  { name: "Programs", href: "/programs", icon: Dumbbell },
  { name: "Recipe Library", href: "/recipes", icon: BookOpen },
  { name: "Nutrition Plan", href: "/nutrition-plans", icon: UtensilsCrossed },
  { name: "Settings", href: "/settings", icon: Settings },
];

const IS_DEV = import.meta.env.DEV || import.meta.env.VITE_ENV !== "production";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { logout } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const logoutMutation = useAdminLogout();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        logout();
      },
    });
  };

  const NavLinks = () => (
    <>
      <div
        className="px-4 py-6"
        style={{ background: "linear-gradient(180deg, #f5f0fc 0%, transparent 100%)" }}
      >
        <h1 className="text-xl font-bold tracking-tight text-sidebar-primary">
          El Super Mama
        </h1>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-muted-foreground">Admin Operations</p>
          {IS_DEV && (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase"
              style={{
                background: "linear-gradient(90deg, #f59e0b, #f97316)",
                color: "#fff",
              }}
            >
              DEV
            </span>
          )}
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => {
          const isActive = location.startsWith(item.href);
          return (
            <Link key={item.name} href={item.href}>
              <div
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground font-medium shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span className="text-sm">{item.name}</span>
              </div>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col w-full">
      {/* Environment banner — only visible in development */}
      <EnvBanner />

      <div className="flex flex-1 w-full">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border fixed inset-y-0 z-10 top-0">
          <NavLinks />
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:pl-64 min-w-0">
          {/* Mobile Header */}
          <header className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card sticky top-0 z-20">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-primary">El Super Mama</h1>
              {IS_DEV && (
                <span
                  className="text-[9px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase"
                  style={{
                    background: "linear-gradient(90deg, #f59e0b, #f97316)",
                    color: "#fff",
                  }}
                >
                  DEV
                </span>
              )}
            </div>
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-0 flex flex-col bg-sidebar border-r-sidebar-border"
              >
                <NavLinks />
              </SheetContent>
            </Sheet>
          </header>

          <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
