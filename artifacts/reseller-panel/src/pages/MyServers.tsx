import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  Server, CheckCircle2, Clock, XCircle, Copy, Eye, EyeOff,
  ExternalLink, RefreshCw, ServerCrash
} from "lucide-react";

interface ServerOrder {
  id: number;
  packageId: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string | null;
  serverName: string;
  status: "pending" | "approved" | "rejected";
  pterodactylServerId: number | null;
  pterodactylServerUuid: string | null;
  pterodactylUserPassword: string | null;
  notes: string | null;
  createdAt: string;
  package: {
    name: string;
    ramMb: number;
    isUnlimited: boolean;
    pricePerMonth: number;
  };
}

const PANEL_URL = "https://panel-private.habibimarket.dpdns.org";
const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const statusConfig = {
  approved: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20", label: "Aktif" },
  pending:  { icon: Clock,        color: "text-yellow-400",  bg: "bg-yellow-400/10",  border: "border-yellow-400/20",  label: "Diproses" },
  rejected: { icon: XCircle,      color: "text-red-400",     bg: "bg-red-400/10",     border: "border-red-400/20",     label: "Ditolak" },
};

export function MyServers() {
  const { reseller, token, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [servers, setServers] = useState<ServerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showPasswords, setShowPasswords] = useState<Record<number, boolean>>({});
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !reseller) setLocation("/login");
  }, [reseller, authLoading, setLocation]);

  const loadServers = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reseller/servers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal memuat data server");
      const data = await res.json();
      setServers(data);
    } catch (err: any) {
      toast({ title: "Gagal memuat", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && reseller && token) loadServers();
  }, [authLoading, reseller, token]);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Tersalin!", description: `${label} telah disalin.` });
  };

  const togglePass = (id: number) =>
    setShowPasswords((p) => ({ ...p, [id]: !p[id] }));

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <PageTransition className="pt-24 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[80vh]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Server Saya</h1>
          <p className="text-muted-foreground">
            Semua server yang telah kamu buat — {servers.length} server total.
          </p>
        </div>
        <button
          onClick={loadServers}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground hover:text-white hover:bg-white/10 transition-all text-sm"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : servers.length === 0 ? (
        <div className="glass-panel rounded-3xl p-16 text-center">
          <ServerCrash className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Belum Ada Server</h3>
          <p className="text-muted-foreground mb-6">Kamu belum membuat server apapun. Yuk mulai order!</p>
          <button
            onClick={() => setLocation("/")}
            className="px-6 py-3 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 rounded-xl font-medium transition-all"
          >
            Lihat Paket
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {servers.map((s) => {
            const cfg = statusConfig[s.status];
            const StatusIcon = cfg.icon;
            const isExpanded = expandedId === s.id;
            const passVisible = showPasswords[s.id] ?? false;

            return (
              <div key={s.id} className={cn("glass-panel rounded-2xl overflow-hidden border transition-all", cfg.border)}>
                {/* Row header - selalu visible */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : s.id)}
                  className="w-full flex items-center gap-4 p-5 text-left hover:bg-white/[0.02] transition-colors"
                >
                  {/* Status icon */}
                  <div className={cn("shrink-0 w-10 h-10 rounded-xl flex items-center justify-center", cfg.bg)}>
                    <StatusIcon className={cn("w-5 h-5", cfg.color)} />
                  </div>

                  {/* Server info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-base">{s.serverName}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold border", cfg.bg, cfg.color, cfg.border)}>
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Server className="w-3.5 h-3.5" />
                        {s.package.name}
                      </span>
                      <span>·</span>
                      <span>{s.customerEmail}</span>
                      <span>·</span>
                      <span>{format(new Date(s.createdAt), "d MMM yyyy, HH:mm", { locale: id })}</span>
                    </div>
                  </div>

                  {/* Expand arrow */}
                  <svg
                    className={cn("w-5 h-5 text-zinc-600 shrink-0 transition-transform", isExpanded && "rotate-180")}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-white/5 pt-4 space-y-4">
                    {s.status === "approved" && s.pterodactylServerUuid ? (
                      <>
                        <p className="text-xs font-bold text-primary mb-3">Kredensial Login Panel</p>

                        {/* URL Panel */}
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">URL Panel</p>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                            <code className="text-sm text-blue-400 font-mono truncate mr-2">{PANEL_URL.replace("https://", "")}</code>
                            <button onClick={() => copy(PANEL_URL, "URL Panel")} className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Email */}
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Email / Username</p>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                            <code className="text-sm text-white font-mono truncate mr-2">{s.customerEmail}</code>
                            <button onClick={() => copy(s.customerEmail, "Email")} className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Password */}
                        {s.pterodactylUserPassword && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Password</p>
                            <div className="bg-black/40 p-3 rounded-xl border border-emerald-500/30 flex items-center justify-between">
                              <code className="text-sm text-emerald-400 font-mono truncate mr-2 tracking-wider">
                                {passVisible ? s.pterodactylUserPassword : "•".repeat(s.pterodactylUserPassword.length)}
                              </code>
                              <div className="flex items-center gap-1 shrink-0">
                                <button onClick={() => togglePass(s.id)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                  {passVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                                <button onClick={() => copy(s.pterodactylUserPassword!, "Password")} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* UUID */}
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Server UUID</p>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                            <code className="text-xs text-zinc-400 font-mono truncate mr-2">{s.pterodactylServerUuid}</code>
                            <button onClick={() => copy(s.pterodactylServerUuid!, "UUID")} className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2 flex-wrap pt-1">
                          <a
                            href={PANEL_URL}
                            target="_blank" rel="noopener noreferrer"
                            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 rounded-xl text-sm font-bold transition-colors"
                          >
                            Login Panel <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`${PANEL_URL}/server/${s.pterodactylServerUuid.split("-")[0]}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-sm font-bold transition-colors"
                          >
                            Buka Server <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </>
                    ) : s.status === "pending" ? (
                      <div className="flex items-center gap-3 text-yellow-400 text-sm">
                        <Clock className="w-4 h-4 shrink-0" />
                        Server sedang dalam antrian, mohon tunggu beberapa saat.
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-red-400 text-sm">
                        <XCircle className="w-4 h-4 shrink-0" />
                        Pesanan ini ditolak. Silakan hubungi admin untuk informasi lebih lanjut.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
