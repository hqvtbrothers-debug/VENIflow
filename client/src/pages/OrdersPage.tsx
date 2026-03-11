import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  ClipboardList, Search, Download, MapPin, Calendar, Package,
  DollarSign, Truck, FileText, Loader2, Clock, Paperclip, Eye
} from "lucide-react";
import type { TransportOrder, OrderEvent } from "@shared/schema";
import { formatDistanceToNow, format } from "date-fns";
import { cs } from "date-fns/locale";

type AttachmentMeta = { id: string; filename: string; contentType: string; sizeBytes: number | null; createdAt: string };
type OrderWithEvents = TransportOrder & { events?: OrderEvent[]; attachments?: AttachmentMeta[] };

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-4">
      <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider mb-2">{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value?: string | number | null }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border last:border-0">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
        <p className="text-sm text-white">{value}</p>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderWithEvents | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const { data: orders = [], isLoading } = useQuery<TransportOrder[]>({ queryKey: ["/api/orders"] });
  const { data: stats } = useQuery<{ total: number; approved: number; exported: number; thisWeek: number }>({
    queryKey: ["/api/orders/stats"],
  });

  const exportMutation = useMutation({
    mutationFn: async (id: string) => {
      setExportingId(id);
      const res = await apiRequest("POST", `/api/orders/${id}/export`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const order = orders.find(o => o.id === id);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${order?.orderNumber || id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return res;
    },
    onSuccess: (_, id) => {
      setExportingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders/stats"] });
      if (selectedOrder?.id === id) {
        setSelectedOrder(prev => prev ? { ...prev, exportStatus: "exported" } : null);
      }
      toast({ title: "✅ Export dokončen", description: "Soubor byl stažen" });
    },
    onError: (err: Error) => {
      setExportingId(null);
      toast({ title: "Chyba exportu", description: err.message, variant: "destructive" });
    },
  });

  const handleSelectOrder = async (order: TransportOrder) => {
    const res = await fetch(`/api/orders/${order.id}`, { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setSelectedOrder(data);
    } else {
      setSelectedOrder(order);
    }
  };

  const filtered = orders.filter(o =>
    !search || [o.customerName, o.orderNumber, o.referenceNumber, o.pickupLocation, o.deliveryLocation]
      .some(f => f?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Objednávky</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Přehled všech přepravních objednávek</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Celkem" value={stats?.total ?? 0} color="text-white" />
        <StatCard label="Schváleno" value={stats?.approved ?? 0} color="text-green-400" />
        <StatCard label="Exportováno" value={stats?.exported ?? 0} color="text-[#00D4D4]" />
        <StatCard label="Tento týden" value={stats?.thisWeek ?? 0} color="text-purple-400" />
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Hledat dle zákazníka, čísla, trasy..."
          className="pl-9 bg-card border-card-border text-white placeholder:text-muted-foreground"
          data-testid="input-search-orders"
        />
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="hidden lg:grid grid-cols-[100px_1fr_1fr_1fr_100px_120px_80px] gap-3 px-4 py-3 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <span>Číslo</span>
          <span>Zákazník</span>
          <span>Nakládka</span>
          <span>Vykládka</span>
          <span>Palety</span>
          <span>Stav</span>
          <span className="text-right">Export</span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-5 h-5 text-[#00D4D4] animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-white font-medium mb-1">Žádné objednávky</p>
            <p className="text-muted-foreground text-sm">Schvalte emaily v inboxu pro vytvoření objednávek</p>
          </div>
        ) : (
          filtered.map((order) => (
            <div
              key={order.id}
              className="hidden lg:grid grid-cols-[100px_1fr_1fr_1fr_100px_120px_80px] gap-3 px-4 py-3.5 border-b border-border table-row-hover cursor-pointer items-center"
              onClick={() => handleSelectOrder(order)}
              data-testid={`row-order-${order.id}`}
            >
              <span className="text-xs font-mono text-[#00D4D4]">{order.orderNumber}</span>
              <span className="text-sm text-white truncate font-medium">{order.customerName}</span>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{order.pickupLocation}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{order.deliveryLocation}</span>
              </div>
              <span className="text-sm text-white">{order.palletCount ? `${order.palletCount} pal` : "—"}</span>
              <div>
                <StatusBadge status={order.exportStatus === "exported" ? "exported" : order.status || "approved"} />
              </div>
              <div className="flex justify-end" onClick={e => e.stopPropagation()}>
                {order.exportStatus !== "exported" ? (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="w-7 h-7 text-[#00D4D4] hover:bg-[#00D4D4]/10"
                    onClick={() => exportMutation.mutate(order.id)}
                    disabled={exportingId === order.id}
                    title="Exportovat"
                    data-testid={`button-export-${order.id}`}
                  >
                    {exportingId === order.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground px-2">✓</span>
                )}
              </div>
            </div>
          ))
        )}

        {/* Mobile list */}
        {filtered.map((order) => (
          <div
            key={`m-${order.id}`}
            className="lg:hidden flex items-start gap-3 px-4 py-4 border-b border-border cursor-pointer hover:bg-accent transition-colors"
            onClick={() => handleSelectOrder(order)}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-[#00D4D4]">{order.orderNumber}</span>
                <StatusBadge status={order.exportStatus === "exported" ? "exported" : order.status || "approved"} />
              </div>
              <p className="text-sm text-white font-medium">{order.customerName}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{order.pickupLocation} → {order.deliveryLocation}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Detail Sheet */}
      <Sheet open={!!selectedOrder} onOpenChange={(o) => !o && setSelectedOrder(null)}>
        <SheetContent className="bg-card border-card-border w-full sm:max-w-xl overflow-y-auto">
          {selectedOrder && (
            <>
              <SheetHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <SheetTitle className="text-white text-lg">{selectedOrder.customerName}</SheetTitle>
                    <p className="text-muted-foreground text-sm font-mono">{selectedOrder.orderNumber}</p>
                  </div>
                  <StatusBadge
                    status={selectedOrder.exportStatus === "exported" ? "exported" : selectedOrder.status || "approved"}
                    size="md"
                  />
                </div>
              </SheetHeader>

              <div className="space-y-5">
                <div className="bg-background border border-border rounded-lg overflow-hidden">
                  <DetailRow icon={MapPin} label="Nakládka" value={selectedOrder.pickupLocation} />
                  <DetailRow icon={MapPin} label="Vykládka" value={selectedOrder.deliveryLocation} />
                  <DetailRow icon={Calendar} label="Datum nakládky" value={selectedOrder.loadingDate || undefined} />
                  <DetailRow icon={Calendar} label="Datum vykládky" value={selectedOrder.unloadingDate || undefined} />
                  <DetailRow icon={Package} label="Náklad" value={selectedOrder.cargoDescription || undefined} />
                  <DetailRow icon={Package} label="Palety" value={selectedOrder.palletCount ? `${selectedOrder.palletCount} EUR palet` : undefined} />
                  <DetailRow icon={DollarSign} label="Cena" value={selectedOrder.priceAmount ? `${selectedOrder.priceAmount} ${selectedOrder.priceCurrency || "EUR"}` : undefined} />
                  <DetailRow icon={FileText} label="Reference" value={selectedOrder.referenceNumber || undefined} />
                  <DetailRow icon={Truck} label="Vozidlo" value={selectedOrder.vehicleRequirement || undefined} />
                  <DetailRow icon={FileText} label="Poznámky" value={selectedOrder.notes || undefined} />
                </div>

                {selectedOrder.exportStatus !== "exported" && (
                  <Button
                    onClick={() => exportMutation.mutate(selectedOrder.id)}
                    disabled={exportingId === selectedOrder.id}
                    className="w-full bg-[#00D4D4] text-black hover:bg-[#00B8B8] font-semibold gap-2"
                    data-testid="button-export-detail"
                  >
                    {exportingId === selectedOrder.id ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Exportování...</>
                    ) : (
                      <><Download className="w-4 h-4" /> Exportovat jako JSON</>
                    )}
                  </Button>
                )}

                {/* Attachments */}
                {selectedOrder.attachments && selectedOrder.attachments.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-muted-foreground" />
                      Přílohy ({selectedOrder.attachments.length})
                    </h3>
                    <div className="space-y-1.5">
                      {selectedOrder.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center gap-3 bg-background border border-border rounded-lg px-3 py-2"
                          data-testid={`attachment-order-${att.id}`}
                        >
                          <FileText className="w-4 h-4 text-[#00D4D4] shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-white truncate">{att.filename}</p>
                            <p className="text-xs text-muted-foreground">
                              {att.contentType}
                              {att.sizeBytes ? ` · ${(att.sizeBytes / 1024).toFixed(1)} KB` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <a
                              href={`/api/attachments/${att.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-white"
                              title="Zobrazit"
                              data-testid={`button-view-order-attachment-${att.id}`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`/api/attachments/${att.id}/download`}
                              className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-white"
                              title="Stáhnout"
                              data-testid={`button-download-order-attachment-${att.id}`}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Events timeline */}
                {selectedOrder.events && selectedOrder.events.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      Aktivita
                    </h3>
                    <div className="space-y-2">
                      {selectedOrder.events.map((event) => (
                        <div key={event.id} className="flex items-center gap-3 text-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-[#00D4D4] shrink-0" />
                          <span className="text-muted-foreground flex-1">{event.eventType}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(event.createdAt), { addSuffix: true, locale: cs })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
