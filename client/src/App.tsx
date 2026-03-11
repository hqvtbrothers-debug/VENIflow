import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import DashboardPage from "@/pages/DashboardPage";
import InboxPage from "@/pages/InboxPage";
import ReviewPage from "@/pages/ReviewPage";
import OrdersPage from "@/pages/OrdersPage";
import ExportPage from "@/pages/ExportPage";
import EmailBoxPage from "@/pages/EmailBoxPage";
import SettingsPage from "@/pages/SettingsPage";
import NotFound from "@/pages/not-found";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: auth, isLoading } = useQuery({ queryKey: ["/api/auth/me"] });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#00D4D4]/30 border-t-[#00D4D4] rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Načítání...</p>
        </div>
      </div>
    );
  }

  if (!auth) {
    return <Redirect to="/login" />;
  }

  return <>{children}</>;
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/" component={() => <ProtectedLayout><DashboardPage /></ProtectedLayout>} />
      <Route path="/dashboard" component={() => <ProtectedLayout><DashboardPage /></ProtectedLayout>} />
      <Route path="/inbox" component={() => <ProtectedLayout><InboxPage /></ProtectedLayout>} />
      <Route path="/inbox/:id/review" component={() => <ProtectedLayout><ReviewPage /></ProtectedLayout>} />
      <Route path="/orders" component={() => <ProtectedLayout><OrdersPage /></ProtectedLayout>} />
      <Route path="/export" component={() => <ProtectedLayout><ExportPage /></ProtectedLayout>} />
      <Route path="/email-box" component={() => <ProtectedLayout><EmailBoxPage /></ProtectedLayout>} />
      <Route path="/settings" component={() => <ProtectedLayout><SettingsPage /></ProtectedLayout>} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
