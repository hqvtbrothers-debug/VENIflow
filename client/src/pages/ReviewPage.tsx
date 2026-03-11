import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  CheckCircle, XCircle, RefreshCw, Save, ArrowLeft, AlertTriangle,
  Loader2, Bot, Mail, Calendar, Package, Truck, DollarSign, FileText, MapPin,
  Paperclip, Download, Eye
} from "lucide-react";
import type { OrderDraft, InboxItem, OrderAttachment } from "@shared/schema";
import { cn } from "@/lib/utils";

type DraftWithInbox = OrderDraft & { inboxItem?: InboxItem };

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 80 ? "#00C853" : pct >= 50 ? "#FFB300" : "#FF4444";
  return (
    <div className="flex items-center gap-3">
      <Bot className="w-4 h-4 text-[#00D4D4] shrink-0" />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">AI jistota extrakce</span>
          <span className="text-xs font-mono font-bold" style={{ color }}>{pct}%</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 8px ${color}40` }}
          />
        </div>
      </div>
    </div>
  );
}

function DraftField({
  label, value, onChange, required, missing, placeholder, icon: Icon, type = "text"
}: {
  label: string; value: string; onChange: (v: string) => void;
  required?: boolean; missing?: boolean; placeholder?: string;
  icon?: React.ComponentType<{ className?: string }>; type?: string;
}) {
  return (
    <div>
      <label className={cn("text-xs font-medium mb-1.5 flex items-center gap-1.5", missing ? "text-red-400" : "text-muted-foreground")}>
        {Icon && <Icon className="w-3 h-3 text-[#00D4D4]/70 shrink-0" />}
        {label}
        {required && <span className="text-red-400">*</span>}
        {missing && <AlertTriangle className="w-3 h-3 text-red-400 ml-auto" />}
      </label>
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        className={cn(
          "bg-input text-white placeholder:text-muted-foreground text-sm transition-colors",
          missing ? "border-red-500/50 focus:border-red-400" : "border-border focus:border-[#00D4D4]"
        )}
      />
    </div>
  );
}

export default function ReviewPage() {
  const { id: inboxItemId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [formData, setFormData] = useState<Partial<DraftWithInbox>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);

  const { data: draft, isLoading } = useQuery<DraftWithInbox>({
    queryKey: ["/api/inbox", inboxItemId, "draft"],
    enabled: !!inboxItemId,
  });

  type AttachmentMeta = { id: string; inboxItemId: string; filename: string; contentType: string; sizeBytes: number | null; createdAt: string };
  const { data: attachments = [] } = useQuery<AttachmentMeta[]>({
    queryKey: ["/api/inbox", inboxItemId, "attachments"],
    enabled: !!inboxItemId,
  });

  useEffect(() => {
    if (draft && !hasChanges) {
      setFormData(draft);
      setDraftId(draft.id);
    }
  }, [draft]);

  const set = (key: string, value: string | number | null) => {
    setFormData(f => ({ ...f, [key]: value }));
    setHasChanges(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!draftId) throw new Error("Draft ID not available");
      const res = await apiRequest("PATCH", `/api/drafts/${draftId}`, formData);
      return res.json();
    },
    onSuccess: () => {
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ["/api/inbox", inboxItemId, "draft"] });
      toast({ title: "Uloženo" });
    },
    onError: (err: Error) => toast({ title: "Chyba", description: err.message, variant: "destructive" }),
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!draftId) throw new Error("Draft ID not available");
      if (hasChanges) await apiRequest("PATCH", `/api/drafts/${draftId}`, formData);
      const res = await apiRequest("POST", `/api/drafts/${draftId}/approve`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      toast({ title: "✅ Objednávka schválena!", description: "Přepravní objednávka byla vytvořena" });
      navigate("/orders");
    },
    onError: (err: Error) => toast({ title: "Chyba schválení", description: err.message, variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!draftId) throw new Error("Draft ID not available");
      const res = await apiRequest("POST", `/api/drafts/${draftId}/reject`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox/stats"] });
      toast({ title: "Draft zamítnut" });
      navigate("/inbox");
    },
  });

  const reparseMutation = useMutation({
    mutationFn: async () => {
      if (!draftId) throw new Error("Draft ID not available");
      const res = await apiRequest("POST", `/api/drafts/${draftId}/reparse`);
      return res.json();
    },
    onSuccess: (data) => {
      setFormData(data);
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ["/api/inbox", inboxItemId, "draft"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({ title: "Re-parsování dokončeno" });
    },
    onError: (err: Error) => toast({ title: "Chyba", description: err.message, variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-[#00D4D4] animate-spin" />
          <p className="text-muted-foreground text-sm">Načítání draftu...</p>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="text-center py-20">
        <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-30" />
        <p className="text-white font-medium mb-2">Draft nenalezen</p>
        <p className="text-muted-foreground text-sm mb-4">Tento email ještě nebyl parsován AI</p>
        <Button variant="outline" onClick={() => navigate("/inbox")} className="border-border text-white gap-2">
          <ArrowLeft className="w-4 h-4" /> Zpět do inboxu
        </Button>
      </div>
    );
  }

  const confidence = Number(formData.aiConfidence || draft.aiConfidence || 0);
  const missingFields = (formData.missingFields || draft.missingFields || []) as string[];
  const warnings = (formData.aiWarnings || draft.aiWarnings || []) as string[];

  const f = formData as any;

  return (
    <div className="space-y-4 animate-fade-in max-w-7xl">
      {/* Header */}
      <div className="flex items-center gap-4 justify-between flex-wrap">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/inbox")} className="text-muted-foreground hover:text-white transition-colors" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">Kontrola objednávky</h1>
            <p className="text-muted-foreground text-sm">{draft.inboxItem?.subject || "Draft objednávky"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => reparseMutation.mutate()}
            disabled={reparseMutation.isPending || !draftId}
            className="border-border text-white hover:bg-accent gap-2"
            data-testid="button-reparse"
          >
            {reparseMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Re-parse AI
          </Button>
          {hasChanges && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="border-border text-white hover:bg-accent gap-2"
              data-testid="button-save"
            >
              {saveMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Uložit
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRejectDialog(true)}
            className="border-red-500/30 text-red-400 hover:bg-red-500/10 gap-2"
            data-testid="button-reject"
          >
            <XCircle className="w-3.5 h-3.5" />
            Zamítnout
          </Button>
          <Button
            size="sm"
            onClick={() => setShowApproveDialog(true)}
            disabled={approveMutation.isPending || !draftId}
            className="bg-green-500 text-white hover:bg-green-600 gap-2"
            data-testid="button-approve"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            Schválit objednávku
          </Button>
        </div>
      </div>

      {/* AI Confidence + Warnings */}
      <div className="bg-card border border-card-border rounded-xl p-4 space-y-3">
        <ConfidenceBar value={confidence} />
        {warnings.length > 0 && (
          <div className="space-y-1.5">
            {warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-orange-400 bg-orange-500/5 border border-orange-500/15 rounded-lg px-3 py-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {w}
              </div>
            ))}
          </div>
        )}
        {missingFields.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/5 border border-red-500/15 rounded-lg px-3 py-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Chybějící povinná pole: <strong>{missingFields.join(", ")}</strong>
          </div>
        )}
      </div>

      {/* Two-panel layout */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Left: Original email */}
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <Mail className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-white">Originální email</span>
          </div>
          <div className="p-4 space-y-3">
            {draft.inboxItem?.fromEmail && (
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Od</p>
                <p className="text-sm text-white font-mono">{draft.inboxItem.fromEmail}</p>
              </div>
            )}
            {draft.inboxItem?.subject && (
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Předmět</p>
                <p className="text-sm text-white font-medium">{draft.inboxItem.subject}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">Tělo emailu</p>
              <div className="bg-input border border-border rounded-lg p-3 max-h-[420px] overflow-y-auto">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
                  {draft.inboxItem?.bodyText || "Žádný text"}
                </pre>
              </div>
            </div>

            {attachments.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Paperclip className="w-3 h-3" />
                  Přílohy ({attachments.length})
                </p>
                <div className="space-y-1.5">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-3 bg-input border border-border rounded-lg px-3 py-2"
                      data-testid={`attachment-${att.id}`}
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
                          data-testid={`button-view-attachment-${att.id}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={`/api/attachments/${att.id}/download`}
                          className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-white"
                          title="Stáhnout"
                          data-testid={`button-download-attachment-${att.id}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Editable draft form */}
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#00D4D4]" />
              <span className="text-sm font-medium text-white">AI Extrahovaná data</span>
            </div>
            <StatusBadge status={draft.reviewStatus || "pending"} />
          </div>
          <div className="p-4 space-y-3 max-h-[520px] overflow-y-auto">
            <DraftField
              label="Zákazník"
              value={f.customerName || ""}
              onChange={v => set("customerName", v)}
              required
              missing={missingFields.includes("customerName")}
              placeholder="Název zákazníka"
              icon={FileText}
            />
            <div className="grid grid-cols-2 gap-3">
              <DraftField
                label="Místo nakládky"
                value={f.pickupLocation || ""}
                onChange={v => set("pickupLocation", v)}
                required
                missing={missingFields.includes("pickupLocation")}
                placeholder="Město, adresa"
                icon={MapPin}
              />
              <DraftField
                label="Místo vykládky"
                value={f.deliveryLocation || ""}
                onChange={v => set("deliveryLocation", v)}
                required
                missing={missingFields.includes("deliveryLocation")}
                placeholder="Město, adresa"
                icon={MapPin}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DraftField
                label="Datum nakládky"
                value={f.loadingDate || ""}
                onChange={v => set("loadingDate", v)}
                required
                missing={missingFields.includes("loadingDate")}
                placeholder="DD.MM.RRRR"
                icon={Calendar}
              />
              <DraftField
                label="Datum vykládky"
                value={f.unloadingDate || ""}
                onChange={v => set("unloadingDate", v)}
                placeholder="DD.MM.RRRR"
                icon={Calendar}
              />
            </div>
            <DraftField
              label="Popis nákladu"
              value={f.cargoDescription || ""}
              onChange={v => set("cargoDescription", v)}
              placeholder="Typ zboží"
              icon={Package}
            />
            <div className="grid grid-cols-3 gap-3">
              <DraftField
                label="Počet palet"
                value={f.palletCount ? String(f.palletCount) : ""}
                onChange={v => set("palletCount", v ? parseInt(v) : null)}
                placeholder="16"
                type="number"
                icon={Package}
              />
              <DraftField
                label="Cena"
                value={f.priceAmount || ""}
                onChange={v => set("priceAmount", v)}
                placeholder="1850.00"
                icon={DollarSign}
              />
              <DraftField
                label="Měna"
                value={f.priceCurrency || ""}
                onChange={v => set("priceCurrency", v)}
                placeholder="EUR"
              />
            </div>
            <DraftField
              label="Reference"
              value={f.referenceNumber || ""}
              onChange={v => set("referenceNumber", v)}
              placeholder="REF-2026-..."
              icon={FileText}
            />
            <DraftField
              label="Požadavek na vozidlo"
              value={f.vehicleRequirement || ""}
              onChange={v => set("vehicleRequirement", v)}
              placeholder="Plachta standard, Mega, Chladírenské..."
              icon={Truck}
            />
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Poznámky</label>
              <Textarea
                value={f.notes || ""}
                onChange={e => set("notes", e.target.value)}
                placeholder="Doplňující informace..."
                className="bg-input border-border text-white placeholder:text-muted-foreground text-sm min-h-[80px] resize-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Approve Dialog */}
      <AlertDialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <AlertDialogContent className="bg-card border-card-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Schválit objednávku?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Bude vytvořena přepravní objednávka pro zákazníka <strong className="text-white">{f.customerName || "?"}</strong>.
              Trasa: <strong className="text-white">{f.pickupLocation || "?"}</strong> → <strong className="text-white">{f.deliveryLocation || "?"}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border text-white hover:bg-accent">Zrušit</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => approveMutation.mutate()}
              className="bg-green-500 text-white hover:bg-green-600"
              data-testid="button-confirm-approve"
            >
              ✅ Schválit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent className="bg-card border-card-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Zamítnout draft?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Draft bude označen jako chybný a vrácen do inboxu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border text-white hover:bg-accent">Zrušit</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => rejectMutation.mutate()}
              className="bg-destructive text-white hover:bg-red-600"
              data-testid="button-confirm-reject"
            >
              Zamítnout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
