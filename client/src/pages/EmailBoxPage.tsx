import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Mail, Clock, Package, Hash, DollarSign, User, Loader2, Inbox
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { cs } from "date-fns/locale";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: string | null;
  totalPrice: string | null;
}

interface EmailOrder {
  id: string;
  orderNumber: string | null;
  customerName: string | null;
  customerEmail: string | null;
  totalAmount: string | null;
  currency: string | null;
  items?: OrderItem[];
}

interface EmailMessage {
  id: string;
  companyId: string;
  fromEmail: string | null;
  toEmail: string | null;
  subject: string | null;
  bodyText: string | null;
  isOrder: number | null;
  status: string;
  receivedAt: string;
  order?: EmailOrder;
  itemCount: number;
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4 border-b border-border">
      <div className="w-20 h-5 skeleton-shimmer rounded" />
      <div className="flex-1 space-y-1.5">
        <div className="w-48 h-4 skeleton-shimmer rounded" />
        <div className="w-32 h-3 skeleton-shimmer rounded" />
      </div>
      <div className="w-24 h-5 skeleton-shimmer rounded" />
    </div>
  );
}

export default function EmailBoxPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: messages = [], isLoading } = useQuery<EmailMessage[]>({
    queryKey: ["/api/email-messages"],
  });

  const { data: detail, isLoading: detailLoading } = useQuery<EmailMessage & { order?: EmailOrder & { items?: OrderItem[] } }>({
    queryKey: ["/api/email-messages", selectedId],
    enabled: !!selectedId,
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white" data-testid="text-emailbox-title">Email Box</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Objednávky přijaté přes e-mailový webhook</p>
      </div>

      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="grid grid-cols-[1fr_140px_120px_100px_80px_80px] gap-4 px-4 py-3 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <span>Předmět</span>
          <span>Zákazník</span>
          <span>Číslo obj.</span>
          <span className="text-right">Částka</span>
          <span className="text-center">Položky</span>
          <span>Stav</span>
        </div>

        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-white font-medium mb-1" data-testid="text-empty-emailbox">Žádné objednávky</p>
            <p className="text-muted-foreground text-sm">
              Objednávky přijaté na vaši intake adresu se zde zobrazí automaticky
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="grid grid-cols-[1fr_140px_120px_100px_80px_80px] gap-4 px-4 py-4 border-b border-border table-row-hover items-center cursor-pointer"
              onClick={() => setSelectedId(msg.id)}
              data-testid={`row-email-${msg.id}`}
            >
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{msg.subject || "(bez předmětu)"}</p>
                <p className="text-muted-foreground text-xs flex items-center gap-1 mt-0.5">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{msg.fromEmail || "—"}</span>
                  <span className="mx-1">·</span>
                  <Clock className="w-3 h-3 shrink-0" />
                  {formatDistanceToNow(new Date(msg.receivedAt), { addSuffix: true, locale: cs })}
                </p>
              </div>
              <div className="text-white text-sm truncate">{msg.order?.customerName || "—"}</div>
              <div className="text-muted-foreground text-sm font-mono truncate">{msg.order?.orderNumber || "—"}</div>
              <div className="text-right text-white text-sm font-medium">
                {msg.order?.totalAmount ? `${msg.order.totalAmount} ${msg.order.currency || ""}` : "—"}
              </div>
              <div className="text-center text-muted-foreground text-sm" data-testid={`text-item-count-${msg.id}`}>
                {msg.itemCount > 0 ? msg.itemCount : "—"}
              </div>
              <div>
                <StatusBadge status={msg.status} />
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!selectedId} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="bg-card border-card-border max-w-3xl sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#00D4D4]" />
              Detail objednávky
            </DialogTitle>
          </DialogHeader>

          {detailLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-[#00D4D4] animate-spin" />
            </div>
          ) : detail ? (
            <div className="space-y-6 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground">Předmět</label>
                    <p className="text-white text-sm" data-testid="text-detail-subject">{detail.subject || "—"}</p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Odesílatel</label>
                    <p className="text-white text-sm flex items-center gap-1">
                      <Mail className="w-3 h-3 text-muted-foreground" />
                      {detail.fromEmail || "—"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Přijato</label>
                    <p className="text-white text-sm flex items-center gap-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      {detail.receivedAt ? format(new Date(detail.receivedAt), "d.M.yyyy HH:mm", { locale: cs }) : "—"}
                    </p>
                  </div>
                </div>

                {detail.order && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-muted-foreground">Zákazník</label>
                      <p className="text-white text-sm flex items-center gap-1">
                        <User className="w-3 h-3 text-muted-foreground" />
                        {detail.order.customerName || "—"}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Číslo objednávky</label>
                      <p className="text-white text-sm flex items-center gap-1">
                        <Hash className="w-3 h-3 text-muted-foreground" />
                        {detail.order.orderNumber || "—"}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Celková částka</label>
                      <p className="text-white text-sm flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-muted-foreground" />
                        {detail.order.totalAmount ? `${detail.order.totalAmount} ${detail.order.currency || ""}` : "—"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {detail.order?.items && detail.order.items.length > 0 && (
                <div>
                  <h3 className="text-white text-sm font-semibold mb-3">Položky objednávky</h3>
                  <div className="bg-background border border-border rounded-lg overflow-hidden">
                    <div className="grid grid-cols-[1fr_80px_100px_100px] gap-3 px-4 py-2.5 border-b border-border text-xs font-semibold text-muted-foreground uppercase">
                      <span>Název</span>
                      <span className="text-center">Množství</span>
                      <span className="text-right">Jednotková cena</span>
                      <span className="text-right">Celkem</span>
                    </div>
                    {detail.order.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="grid grid-cols-[1fr_80px_100px_100px] gap-3 px-4 py-3 border-b border-border last:border-b-0"
                        data-testid={`row-order-item-${idx}`}
                      >
                        <span className="text-white text-sm">{item.name}</span>
                        <span className="text-center text-white text-sm">{item.quantity}</span>
                        <span className="text-right text-muted-foreground text-sm">{item.unitPrice || "—"}</span>
                        <span className="text-right text-white text-sm font-medium">{item.totalPrice || "—"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.bodyText && (
                <div>
                  <h3 className="text-white text-sm font-semibold mb-2">Původní text emailu</h3>
                  <pre className="text-muted-foreground text-xs bg-background border border-border rounded-lg p-4 whitespace-pre-wrap max-h-48 overflow-y-auto font-mono">
                    {detail.bodyText}
                  </pre>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
