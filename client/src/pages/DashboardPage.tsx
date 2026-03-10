import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Inbox, ClipboardList, Download, Plus, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import type { OrderEvent, TransportOrder, InboxItem } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { cs } from "date-fns/locale";

function StatCard({ icon: Icon, label, value, sub, color = "cyan" }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  sub?: string;
  color?: "cyan" | "green" | "orange" | "purple";
}) {
  const colors = {
    cyan: "text-[#00D4D4] bg-[#00D4D4]/10 border-[#00D4D4]/20",
    green: "text-green-400 bg-green-500/10 border-green-500/20",
    orange: "text-orange-400 bg-orange-500/10 border-orange-500/20",
    purple: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  };

  return (
    <div className="bg-card border border-card-border rounded-xl p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider mb-1">{label}</p>
        <p className="text-3xl font-bold text-white">{value}</p>
        {sub && <p className="text-muted-foreground text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function EventIcon({ type }: { type: string }) {
  if (type === "ORDER_APPROVED") return <div className="w-7 h-7 rounded-full bg-green-500/15 border border-green-500/20 flex items-center justify-center"><ClipboardList className="w-3.5 h-3.5 text-green-400" /></div>;
  if (type === "ORDER_EXPORTED") return <div className="w-7 h-7 rounded-full bg-[#00D4D4]/15 border border-[#00D4D4]/20 flex items-center justify-center"><Download className="w-3.5 h-3.5 text-[#00D4D4]" /></div>;
  return <div className="w-7 h-7 rounded-full bg-muted border border-border flex items-center justify-center"><Clock className="w-3.5 h-3.5 text-muted-foreground" /></div>;
}

const eventLabels: Record<string, string> = {
  ORDER_APPROVED: "Objednávka schválena",
  ORDER_EXPORTED: "Objednávka exportována",
  ORDER_CREATED: "Objednávka vytvořena",
};

export default function DashboardPage() {
  const { data: auth } = useQuery<{ user: any; company: any }>({ queryKey: ["/api/auth/me"] });
  const { data: orderStats } = useQuery<{ total: number; approved: number; exported: number; thisWeek: number }>({
    queryKey: ["/api/orders/stats"],
  });
  const { data: inboxStats } = useQuery<{ status: string; cnt: number }[]>({
    queryKey: ["/api/inbox/stats"],
  });
  const { data: events } = useQuery<OrderEvent[]>({ queryKey: ["/api/events"] });
  const { data: orders } = useQuery<TransportOrder[]>({ queryKey: ["/api/orders"] });

  const pendingReview = inboxStats?.find(s => s.status === "needs_review")?.cnt || 0;
  const pendingApproval = inboxStats?.find(s => s.status === "ready_for_approval")?.cnt || 0;
  const totalPending = pendingReview + pendingApproval;

  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toISOString().split("T")[0];
    const count = orders?.filter(o => o.createdAt && new Date(o.createdAt).toISOString().startsWith(dayStr)).length || 0;
    return {
      day: d.toLocaleDateString("cs", { weekday: "short" }),
      objednávky: count,
    };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Dobrý den, <span className="text-gradient-cyan">{auth?.user?.name?.split(" ")[0] || "Dispečer"}</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">{auth?.company?.name} · {new Date().toLocaleDateString("cs", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link href="/inbox">
          <Button className="bg-white text-black hover:bg-white/90 font-semibold gap-2 hidden sm:flex" data-testid="button-new-order">
            <Plus className="w-4 h-4" />
            Nová objednávka
          </Button>
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Inbox} label="Ke zpracování" value={totalPending} sub="emailů v inboxu" color="orange" />
        <StatCard icon={ClipboardList} label="Celkem zakázek" value={orderStats?.total ?? 0} sub="všechny časy" color="cyan" />
        <StatCard icon={ClipboardList} label="Schváleno" value={orderStats?.approved ?? 0} sub="čeká na export" color="green" />
        <StatCard icon={Download} label="Exportováno" value={orderStats?.exported ?? 0} sub="tento týden" color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-white">Objednávky — posledních 7 dní</h2>
            <span className="text-xs text-muted-foreground">Přidáno do systému</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fill: "#666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#666", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: "#111", border: "1px solid #1E1E1E", borderRadius: 8, fontSize: 12, color: "#fff" }}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              <Bar dataKey="objednávky" fill="#00D4D4" radius={[4, 4, 0, 0]} fillOpacity={0.8} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quick actions */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4">Rychlé akce</h2>
          <div className="space-y-2">
            <Link href="/inbox">
              <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors group" data-testid="action-inbox">
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                  <Inbox className="w-4 h-4 text-orange-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Email Inbox</p>
                  {totalPending > 0 && <p className="text-xs text-orange-400">{totalPending} ke zpracování</p>}
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-white transition-colors" />
              </div>
            </Link>
            <Link href="/orders">
              <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors group" data-testid="action-orders">
                <div className="w-8 h-8 rounded-lg bg-[#00D4D4]/10 border border-[#00D4D4]/20 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-[#00D4D4]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Objednávky</p>
                  <p className="text-xs text-muted-foreground">{orderStats?.approved || 0} schváleno</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-white transition-colors" />
              </div>
            </Link>
            <Link href="/export">
              <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors group" data-testid="action-export">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <Download className="w-4 h-4 text-green-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Export</p>
                  <p className="text-xs text-muted-foreground">{orderStats?.exported || 0} exportováno</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-white transition-colors" />
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h2 className="font-semibold text-white mb-4">Poslední aktivita</h2>
        {!events || events.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">Zatím žádná aktivita</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.slice(0, 8).map((event) => (
              <div key={event.id} className="flex items-center gap-3">
                <EventIcon type={event.eventType} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white">{eventLabels[event.eventType] || event.eventType}</p>
                  <p className="text-xs text-muted-foreground font-mono">ID: {event.entityId.slice(0, 8)}...</p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(event.createdAt), { addSuffix: true, locale: cs })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
