import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import logoImg from "/logo.png";
import {
  LayoutDashboard,
  Inbox,
  ClipboardList,
  Download,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Building2,
  User,
  Bell,
  MailOpen,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
  badge?: number;
}

function NavLink({ item, collapsed, onClick }: { item: NavItem; collapsed: boolean; onClick?: () => void }) {
  const [location] = useLocation();
  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
  const Icon = item.icon;

  return (
    <Link href={item.href} onClick={onClick}>
      <div
        className={cn(
          "relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150",
          "group",
          isActive
            ? "bg-white/5 text-white nav-active"
            : "text-sidebar-foreground hover:bg-white/5 hover:text-white"
        )}
        data-testid={`nav-${item.href.replace("/", "") || "dashboard"}`}
      >
        <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#00D4D4]" : "text-muted-foreground group-hover:text-white transition-colors")} />
        {!collapsed && (
          <>
            <span className="text-sm font-medium flex-1">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <Badge className="bg-[#00D4D4]/20 text-[#00D4D4] border-[#00D4D4]/30 text-xs px-1.5 py-0 h-5">
                {item.badge}
              </Badge>
            )}
          </>
        )}
      </div>
    </Link>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast } = useToast();
  const [location] = useLocation();

  const { data: auth } = useQuery<{ user: any; company: any }>({ queryKey: ["/api/auth/me"] });
  const { data: inboxStats } = useQuery<{ status: string; cnt: number }[]>({
    queryKey: ["/api/inbox/stats"],
    refetchInterval: 30000,
  });

  const pendingCount = inboxStats?.reduce((acc, s) =>
    s.status === "needs_review" || s.status === "new_inbox" ? acc + s.cnt : acc, 0) || 0;

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      window.location.href = "/login";
    },
    onError: () => toast({ title: "Chyba při odhlašování", variant: "destructive" }),
  });

  const navItems: NavItem[] = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/" },
    { icon: Inbox, label: "Inbox", href: "/inbox", badge: pendingCount },
    { icon: ClipboardList, label: "Objednávky", href: "/orders" },
    { icon: Download, label: "Export", href: "/export" },
    { icon: MailOpen, label: "Email Box", href: "/email-box" },
    { icon: Settings, label: "Nastavení", href: "/settings" },
  ];

  const pageTitle: Record<string, string> = {
    "/": "Dashboard",
    "/dashboard": "Dashboard",
    "/inbox": "Email Inbox",
    "/orders": "Objednávky",
    "/export": "Export",
    "/email-box": "Email Box",
    "/settings": "Nastavení",
  };

  const currentTitle = Object.entries(pageTitle).find(([path]) =>
    path === location || (path !== "/" && location.startsWith(path))
  )?.[1] || "TransLog";

  const SidebarContent = ({ collapsed = false, onClose }: { collapsed?: boolean; onClose?: () => void }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border">
        <img src={logoImg} alt="TransLog" className="h-6 object-contain" />
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground truncate">{auth?.company?.name || "TransLog SaaS"}</p>
          </div>
        )}
        {onClose && (
          <button onClick={onClose} className="ml-auto text-muted-foreground hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className={cn("text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 px-1", collapsed && "hidden")}>
          Navigace
        </p>
        {navItems.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} onClick={onClose} />
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-7 h-7 rounded-full bg-[#00D4D4]/20 border border-[#00D4D4]/30 flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5 text-[#00D4D4]" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate font-medium">{auth?.user?.name || "Uživatel"}</p>
              <p className="text-xs text-muted-foreground truncate">{auth?.user?.email}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={() => logoutMutation.mutate()}
              className="text-muted-foreground hover:text-destructive transition-colors p-1"
              title="Odhlásit se"
              data-testid="button-logout"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-sidebar border-r border-sidebar-border shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
            <SidebarContent onClose={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 border-b border-border flex items-center px-6 gap-4 shrink-0 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
          <button
            className="lg:hidden text-muted-foreground hover:text-white transition-colors"
            onClick={() => setSidebarOpen(true)}
            data-testid="button-menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">TransLog</span>
            <ChevronRight className="w-3 h-3 text-muted-foreground" />
            <span className="text-white font-medium">{currentTitle}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-[#00D4D4]/10 border border-[#00D4D4]/20 rounded-full">
              <div className="w-1.5 h-1.5 bg-[#00D4D4] rounded-full animate-pulse" />
              <span className="text-[10px] text-[#00D4D4] font-medium tracking-wide">AI AKTIVNÍ</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
