import { cn } from "@/lib/utils";

type StatusType =
  | "new_inbox" | "parsing" | "needs_review" | "ready_for_approval" | "error"
  | "pending" | "approved" | "rejected"
  | "exported" | "cancelled" | "failed"
  | "processed" | "ignored";

const statusConfig: Record<StatusType, { label: string; className: string; dot?: string }> = {
  new_inbox: { label: "Nový", className: "bg-gray-500/10 text-gray-400 border-gray-500/20", dot: "bg-gray-400" },
  parsing: { label: "Parsování...", className: "bg-[#00D4D4]/10 text-[#00D4D4] border-[#00D4D4]/20", dot: "bg-[#00D4D4] animate-pulse" },
  needs_review: { label: "Ke kontrole", className: "bg-orange-500/10 text-orange-400 border-orange-500/20 glow-orange", dot: "bg-orange-400" },
  ready_for_approval: { label: "Ke schválení", className: "bg-green-500/10 text-green-400 border-green-500/20", dot: "bg-green-400" },
  error: { label: "Chyba", className: "bg-red-500/10 text-red-400 border-red-500/20 glow-red", dot: "bg-red-400" },
  pending: { label: "Čeká", className: "bg-gray-500/10 text-gray-400 border-gray-500/20", dot: "bg-gray-400" },
  approved: { label: "Schváleno", className: "bg-green-500/10 text-green-400 border-green-500/20 glow-green", dot: "bg-green-400" },
  rejected: { label: "Zamítnuto", className: "bg-red-500/10 text-red-400 border-red-500/20", dot: "bg-red-400" },
  exported: { label: "Exportováno", className: "bg-[#00D4D4]/10 text-[#00D4D4] border-[#00D4D4]/20 glow-cyan-sm", dot: "bg-[#00D4D4]" },
  cancelled: { label: "Zrušeno", className: "bg-gray-500/10 text-gray-400 border-gray-500/20", dot: "bg-gray-400" },
  failed: { label: "Selhalo", className: "bg-red-500/10 text-red-400 border-red-500/20", dot: "bg-red-400" },
  processed: { label: "Zpracováno", className: "bg-green-500/10 text-green-400 border-green-500/20", dot: "bg-green-400" },
  ignored: { label: "Ignorováno", className: "bg-gray-500/10 text-gray-400 border-gray-500/20", dot: "bg-gray-400" },
};

export function StatusBadge({ status, size = "sm" }: { status: string; size?: "sm" | "md" }) {
  const config = statusConfig[status as StatusType] || {
    label: status,
    className: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    dot: "bg-gray-400"
  };

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 border rounded-full font-medium",
      size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
      config.className
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  );
}
