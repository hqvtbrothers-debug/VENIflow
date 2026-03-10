import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Truck, Eye, EyeOff } from "lucide-react";
import logoImg from "/logo.png";

const loginSchema = z.object({
  email: z.string().email("Neplatný email"),
  password: z.string().min(1, "Heslo je povinné"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const res = await apiRequest("POST", "/api/auth/login", data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/auth/me"], data);
      navigate("/");
    },
    onError: (err: Error) => {
      toast({ title: "Chyba přihlášení", description: err.message, variant: "destructive" });
    },
  });

  const fillDemo = () => {
    form.setValue("email", "dispatcher@demo.cz");
    form.setValue("password", "demo1234");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#00D4D4]/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="flex items-center justify-center mb-10">
          <img src={logoImg} alt="TransLog" className="h-8 object-contain" />
        </div>

        {/* Card */}
        <div className="bg-card border border-card-border rounded-xl p-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-1.5">Přihlásit se</h1>
            <p className="text-muted-foreground text-sm">Přistupte ke své dispečerské platformě</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit((d) => loginMutation.mutate(d))} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-muted-foreground">Email</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="dispatcher@firma.cz"
                        className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4] focus:ring-[#00D4D4]/20"
                        data-testid="input-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-muted-foreground">Heslo</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4] focus:ring-[#00D4D4]/20 pr-10"
                          data-testid="input-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-white text-black hover:bg-white/90 font-semibold h-11 mt-2"
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Přihlašování...
                  </span>
                ) : "Přihlásit se"}
              </Button>
            </form>
          </Form>

          {/* Demo hint */}
          <div className="mt-5 p-3 bg-[#00D4D4]/5 border border-[#00D4D4]/15 rounded-lg">
            <p className="text-xs text-muted-foreground mb-2">Demo přihlašovací údaje:</p>
            <p className="text-xs text-[#00D4D4] font-mono">dispatcher@demo.cz / demo1234</p>
            <button
              onClick={fillDemo}
              className="mt-2 text-xs text-muted-foreground hover:text-white transition-colors underline"
            >
              Vyplnit automaticky
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Nemáte účet?{" "}
            <Link href="/register" className="text-white hover:text-[#00D4D4] transition-colors font-medium">
              Registrace
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          TransLog SaaS · Logistics Operations Platform
        </p>
      </div>
    </div>
  );
}
