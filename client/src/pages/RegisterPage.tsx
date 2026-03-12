imporbash commit-migration.sh
git push origin maint { useState } from "react";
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
import { Eye, EyeOff } from "lucide-react";
import logoImg from "/logo.png";

const registerSchema = z.object({
  companyName: z.string().min(2, "Název firmy je povinný"),
  name: z.string().min(2, "Jméno je povinné"),
  email: z.string().email("Neplatný email"),
  password: z.string().min(6, "Heslo musí mít alespoň 6 znaků"),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { companyName: "", name: "", email: "", password: "" },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterForm) => {
      const res = await apiRequest("POST", "/api/auth/register", data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/auth/me"], data);
      navigate("/");
    },
    onError: (err: Error) => {
      toast({ title: "Chyba registrace", description: err.message, variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#00D4D4]/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center justify-center mb-10">
          <img src={logoImg} alt="TransLog" className="h-8 object-contain" />
        </div>

        <div className="bg-card border border-card-border rounded-xl p-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-1.5">Vytvořit účet</h1>
            <p className="text-muted-foreground text-sm">Spusťte svou logistickou platformu</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit((d) => registerMutation.mutate(d))} className="space-y-4">
              <FormField
                control={form.control}
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-muted-foreground">Název firmy</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="TransLog s.r.o." className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4]" data-testid="input-company-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-muted-foreground">Vaše jméno</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Jan Novák" className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4]" data-testid="input-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-muted-foreground">Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="jan@firma.cz" className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4]" data-testid="input-email" />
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
                        <Input {...field} type={showPassword ? "text" : "password"} placeholder="Minimálně 6 znaků" className="bg-input border-border text-white placeholder:text-muted-foreground focus:border-[#00D4D4] pr-10" data-testid="input-password" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors">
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
                disabled={registerMutation.isPending}
                data-testid="button-register"
              >
                {registerMutation.isPending ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Registrace...
                  </span>
                ) : "Vytvořit účet"}
              </Button>
            </form>
          </Form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Máte účet?{" "}
            <Link href="/login" className="text-white hover:text-[#00D4D4] transition-colors font-medium">
              Přihlásit se
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
