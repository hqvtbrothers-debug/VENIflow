import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Copy, Check, Mail, Settings, Info } from "lucide-react";

export default function SettingsPage() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: intakeData, isLoading } = useQuery<{ intakeAddress: string | null; token: string | null }>({
    queryKey: ["/api/settings/email-intake"],
  });

  const handleCopy = async () => {
    if (!intakeData?.intakeAddress) return;
    try {
      await navigator.clipboard.writeText(intakeData.intakeAddress);
      setCopied(true);
      toast({ title: "Zkopírováno do schránky" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Chyba při kopírování", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white" data-testid="text-settings-title">Nastavení</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Konfigurace a nastavení vaší firmy</p>
      </div>

      <div className="bg-card border border-card-border rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-[#00D4D4]/10 border border-[#00D4D4]/20 rounded-lg flex items-center justify-center">
            <Mail className="w-5 h-5 text-[#00D4D4]" />
          </div>
          <div>
            <h2 className="text-white font-semibold text-lg">Nastavení e-mailu</h2>
            <p className="text-muted-foreground text-sm">Automatický příjem objednávek přes e-mail</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <div className="w-full h-12 skeleton-shimmer rounded-lg" />
            <div className="w-64 h-4 skeleton-shimmer rounded" />
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <label className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2 block">
                Vaše intake adresa
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-background border border-border rounded-lg px-4 py-3 font-mono text-sm text-white select-all" data-testid="text-intake-address">
                  {intakeData?.intakeAddress || "Adresa není k dispozici"}
                </div>
                <Button
                  variant="outline"
                  className="border-border text-white hover:bg-accent shrink-0 gap-2"
                  onClick={handleCopy}
                  disabled={!intakeData?.intakeAddress}
                  data-testid="button-copy-address"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Zkopírováno" : "Kopírovat"}
                </Button>
              </div>
            </div>

            <div className="bg-background border border-border rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-[#00D4D4] shrink-0 mt-0.5" />
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p className="text-white font-medium">Jak nastavit přeposílání?</p>
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>Otevřete nastavení vašeho e-mailového klienta (Gmail, Outlook, apod.)</li>
                    <li>Najděte sekci „Přeposílání" nebo „Forwarding"</li>
                    <li>Přidejte výše uvedenou adresu jako cíl přeposílání</li>
                    <li>Nastavte filtr pro objednávkové e-maily (volitelné)</li>
                    <li>Potvrd'te přeposílání — e-maily se začnou zobrazovat v Email Boxu</li>
                  </ol>
                  <p className="mt-3 text-xs">
                    AI automaticky rozpozná, zda se jedná o objednávku, a extrahuje klíčová data
                    (zákazník, číslo objednávky, položky, cena).
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
