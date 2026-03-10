import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { Download, FileJson, MapPin, Package, Loader2, CheckCircle } from "lucide-react";
import type { TransportOrder } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { cs } from "date-fns/locale";
import { useState } from "react";

export default function ExportPage() {
  const { toast } = useToast();
  const [exportingId, setExportingId] = useState<string | null>(null);

  const { data: orders = [], isLoading } = useQuery<TransportOrder[]>({ queryKey: ["/api/orders"] });

  const exportable = orders.filter(o => o.exportStatus !== "exported");
  const exported = orders.filter(o => o.exportStatus === "exported");

  const exportMutation = useMutation({
    mutationFn: async (id: string) => {
      setExportingId(id);
      const res = await apiRequest("POST", `/api/orders/${id}/export`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const order = orders.find(o => o.id === id);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${order?.orderNumber || id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    onSuccess: (_, id) => {
      setExportingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders/stats"] });
      toast({ title: "✅ Export dokončen", description: "JSON soubor byl stažen" });
    },
    onError: (err: Error) => {
      setExportingId(null);
      toast({ title: "Chyba exportu", description: err.message, variant: "destructive" });
    },
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Export</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Exportujte schválené objednávky jako JSON soubory</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Ke exportu</p>
          <p className="text-3xl font-bold text-orange-400">{exportable.length}</p>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Exportováno</p>
          <p className="text-3xl font-bold text-[#00D4D4]">{exported.length}</p>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Celkem</p>
          <p className="text-3xl font-bold text-white">{orders.length}</p>
        </div>
      </div>

      {/* Exportable orders */}
      {exportable.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center gap-2">
            <FileJson className="w-4 h-4 text-orange-400" />
            <h2 className="font-semibold text-white">Ke exportu ({exportable.length})</h2>
          </div>
          <div className="divide-y divide-border">
            {exportable.map((order) => (
              <div key={order.id} className="flex items-center gap-4 px-5 py-4 hover:bg-accent transition-colors" data-testid={`export-row-${order.id}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-[#00D4D4]">{order.orderNumber}</span>
                    <StatusBadge status="approved" />
                  </div>
                  <p className="text-sm text-white font-medium">{order.customerName}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {order.pickupLocation} → {order.deliveryLocation}
                    {order.palletCount && <><span className="mx-1">·</span><Package className="w-3 h-3" />{order.palletCount} pal</>}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground shrink-0">
                  {order.priceAmount ? `${order.priceAmount} ${order.priceCurrency || "EUR"}` : "—"}
                </div>
                <Button
                  onClick={() => exportMutation.mutate(order.id)}
                  disabled={exportingId === order.id}
                  className="bg-[#00D4D4] text-black hover:bg-[#00B8B8] font-semibold gap-2 shrink-0"
                  size="sm"
                  data-testid={`button-export-${order.id}`}
                >
                  {exportingId === order.id ? (
                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Exportuji...</>
                  ) : (
                    <><Download className="w-3.5 h-3.5" /> Exportovat JSON</>
                  )}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exported orders history */}
      {exported.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-[#00D4D4]" />
            <h2 className="font-semibold text-white">Historie exportů ({exported.length})</h2>
          </div>
          <div className="divide-y divide-border">
            {exported.map((order) => (
              <div key={order.id} className="flex items-center gap-4 px-5 py-4 hover:bg-accent transition-colors opacity-70">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-muted-foreground">{order.orderNumber}</span>
                    <StatusBadge status="exported" />
                  </div>
                  <p className="text-sm text-muted-foreground">{order.customerName}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {order.exportedAt && formatDistanceToNow(new Date(order.exportedAt), { addSuffix: true, locale: cs })}
                  </p>
                </div>
                <Button
                  onClick={() => exportMutation.mutate(order.id)}
                  variant="outline"
                  size="sm"
                  className="border-border text-muted-foreground hover:text-white hover:bg-accent gap-1.5 shrink-0"
                  data-testid={`button-reexport-${order.id}`}
                >
                  <Download className="w-3.5 h-3.5" /> Znovu stáhnout
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {orders.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <Download className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-30" />
          <p className="text-white font-medium mb-1">Žádné objednávky k exportu</p>
          <p className="text-muted-foreground text-sm">Schvalte objednávky v inboxu, poté je exportujte zde</p>
        </div>
      )}
    </div>
  );
}
