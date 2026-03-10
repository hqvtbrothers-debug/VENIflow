import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Plus, Inbox, Mail, Clock, Trash2, Eye, Zap, Search, RefreshCw, Loader2
} from "lucide-react";
import type { InboxItem } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { cs } from "date-fns/locale";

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

export default function InboxPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");
  const [parsingId, setParsingId] = useState<string | null>(null);

  const [form, setForm] = useState({ fromEmail: "", subject: "", bodyText: "" });

  const { data: items = [], isLoading } = useQuery<InboxItem[]>({ queryKey: ["/api/inbox"] });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await apiRequest("POST", "/api/inbox", data);
      return res.json();
    },
    onSuccess: (item: InboxItem) => {
      setShowNew(false);
      setForm({ fromEmail: "", subject: "", bodyText: "" });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox/stats"] });
      parseMutation.mutate(item.id);
    },
    onError: (err: Error) => toast({ title: "Chyba", description: err.message, variant: "destructive" }),
  });

  const parseMutation = useMutation({
    mutationFn: async (id: string) => {
      setParsingId(id);
      const res = await apiRequest("POST", `/api/inbox/${id}/parse`);
      return res.json();
    },
    onSuccess: (data, id) => {
      setParsingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox/stats"] });
      toast({ title: "AI parsování dokončeno", description: "Draft objednávky byl vytvořen" });
      if (data.draft) navigate(`/inbox/${id}/review`);
    },
    onError: (err: Error, id) => {
      setParsingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({ title: "Chyba parsování", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/inbox/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inbox/stats"] });
      toast({ title: "Smazáno" });
    },
  });

  const filtered = items.filter(item =>
    !search || [item.subject, item.fromEmail, item.bodyText].some(f =>
      f?.toLowerCase().includes(search.toLowerCase())
    )
  );

  const handleOpen = (item: InboxItem) => {
    if (["needs_review", "ready_for_approval"].includes(item.processingStatus || "")) {
      navigate(`/inbox/${item.id}/review`);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Email Inbox</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Přepravní emaily ke zpracování AI</p>
        </div>
        <Button
          onClick={() => setShowNew(true)}
          className="bg-white text-black hover:bg-white/90 font-semibold gap-2"
          data-testid="button-new-inbox"
        >
          <Plus className="w-4 h-4" />
          Nový email
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Hledat v inboxu..."
          className="pl-9 bg-card border-card-border text-white placeholder:text-muted-foreground"
          data-testid="input-search"
        />
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[120px_1fr_180px_100px] gap-4 px-4 py-3 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <span>Stav</span>
          <span>Email</span>
          <span>Přijato</span>
          <span className="text-right">Akce</span>
        </div>

        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-white font-medium mb-1">Inbox je prázdný</p>
            <p className="text-muted-foreground text-sm mb-4">Vložte email s přepravní objednávkou</p>
            <Button onClick={() => setShowNew(true)} variant="outline" className="border-border text-white hover:bg-accent gap-2">
              <Plus className="w-4 h-4" /> Přidat email
            </Button>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[120px_1fr_180px_100px] gap-4 px-4 py-4 border-b border-border table-row-hover items-center cursor-pointer"
              onClick={() => handleOpen(item)}
              data-testid={`row-inbox-${item.id}`}
            >
              <div>
                {parsingId === item.id ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#00D4D4]/10 text-[#00D4D4] border border-[#00D4D4]/20 rounded-full text-xs">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Parsování...
                  </span>
                ) : (
                  <StatusBadge status={item.processingStatus || "new_inbox"} />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{item.subject || "(bez předmětu)"}</p>
                <p className="text-muted-foreground text-xs flex items-center gap-1 mt-0.5">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.fromEmail || "Neznámý odesílatel"}</span>
                </p>
              </div>
              <div className="text-muted-foreground text-sm flex items-center gap-1">
                <Clock className="w-3 h-3 shrink-0" />
                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: cs })}
              </div>
              <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                {item.processingStatus === "new_inbox" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="w-8 h-8 text-[#00D4D4] hover:text-[#00D4D4] hover:bg-[#00D4D4]/10"
                    onClick={() => parseMutation.mutate(item.id)}
                    disabled={parsingId !== null}
                    title="Spustit AI parsování"
                    data-testid={`button-parse-${item.id}`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                  </Button>
                )}
                {["needs_review", "ready_for_approval"].includes(item.processingStatus || "") && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="w-8 h-8 text-white hover:bg-accent"
                    onClick={() => navigate(`/inbox/${item.id}/review`)}
                    title="Zkontrolovat"
                    data-testid={`button-review-${item.id}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="w-8 h-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={() => deleteMutation.mutate(item.id)}
                  title="Smazat"
                  data-testid={`button-delete-${item.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Email Dialog */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="bg-card border-card-border max-w-2xl sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#00D4D4]" />
              Vložit email pro AI zpracování
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Od (email)</label>
                <Input
                  value={form.fromEmail}
                  onChange={e => setForm(f => ({ ...f, fromEmail: e.target.value }))}
                  placeholder="logistics@firma.de"
                  className="bg-input border-border text-white placeholder:text-muted-foreground text-sm"
                  data-testid="input-from-email"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Předmět</label>
                <Input
                  value={form.subject}
                  onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="Objednávka přepravy - REF-..."
                  className="bg-input border-border text-white placeholder:text-muted-foreground text-sm"
                  data-testid="input-subject"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Text emailu *</label>
              <Textarea
                value={form.bodyText}
                onChange={e => setForm(f => ({ ...f, bodyText: e.target.value }))}
                placeholder="Vložte celý text přepravního emailu zde...&#10;&#10;AI automaticky extrahuje: zákazník, nakládka, vykládka, datum, palety, cena..."
                className="bg-input border-border text-white placeholder:text-muted-foreground text-sm min-h-[220px] font-mono text-xs leading-relaxed resize-none"
                data-testid="input-body-text"
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" className="border-border text-white hover:bg-accent" onClick={() => setShowNew(false)}>
                Zrušit
              </Button>
              <Button
                onClick={() => createMutation.mutate(form)}
                disabled={!form.bodyText || createMutation.isPending}
                className="bg-white text-black hover:bg-white/90 font-semibold gap-2"
                data-testid="button-submit-email"
              >
                {createMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Zpracování...</>
                ) : (
                  <><Zap className="w-4 h-4" /> Spustit AI analýzu</>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
