import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Check, X, Server, Loader2, Trash2, Copy, Eye, EyeOff, Search, RefreshCw, ExternalLink, ChevronDown, Filter, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { CreateServerModal } from "@/components/ui/CreateServerModal";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const PANEL_URL = "https://panel-private.habibimarket.dpdns.org";

interface OrdersTabProps { token: string }

type Status = "pending" | "approved" | "rejected";

interface AdminOrder {
  id: number;
  resellerId: number | null;
  resellerName: string | null;
  resellerUsername: string | null;
  packageId: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string | null;
  serverName: string;
  status: Status;
  pterodactylServerId: number | null;
  pterodactylServerUuid: string | null;
  pterodactylUserPassword: string | null;
  notes: string | null;
  createdAt: string;
  package: { name: string; ramMb: number; isUnlimited: boolean };
}

const statusCfg: Record<Status, { label: string; cls: string }> = {
  approved: { label: "AKTIF",    cls: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" },
  pending:  { label: "PENDING",  cls: "bg-yellow-400/10  text-yellow-400  border-yellow-400/20"  },
  rejected: { label: "DITOLAK", cls: "bg-red-400/10     text-red-400     border-red-400/20"     },
};

function makeApiCall(token: string) {
  return async function apiCall(path: string, options: RequestInit = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || "Permintaan gagal");
    return data;
  };
}

export function OrdersTab({ token }: OrdersTabProps) {
  const apiCall = makeApiCall(token);
  const [orders, setOrders]       = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch]       = useState("");
  const [filter, setFilter]       = useState<"all" | Status>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showPass, setShowPass]   = useState<Record<number, boolean>>({});
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await apiCall("/admin/orders-full");
      setOrders(data);
    } catch (err: any) {
      toast({ title: "Gagal memuat data", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const approve = async (order: AdminOrder) => {
    setLoadingId(order.id);
    try {
      await apiCall(`/admin/orders/${order.id}/approve`, { method: "POST" });
      toast({ title: "Berhasil!", description: "Pesanan disetujui & server dibuat." });
      load();
    } catch (err: any) {
      toast({ title: "Gagal approve", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const reject = async (order: AdminOrder) => {
    setLoadingId(order.id);
    try {
      await apiCall(`/admin/orders/${order.id}/reject`, { method: "POST" });
      toast({ title: "Berhasil", description: "Pesanan ditolak." });
      load();
    } catch (err: any) {
      toast({ title: "Gagal reject", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const remove = async (order: AdminOrder) => {
    if (!confirm(`Hapus pesanan #${order.id} (${order.serverName})? Tindakan ini tidak bisa dibatalkan.`)) return;
    setLoadingId(order.id);
    try {
      await apiCall(`/admin/orders/${order.id}`, { method: "DELETE" });
      toast({ title: "Dihapus", description: `Pesanan #${order.id} telah dihapus.` });
      setExpandedId(null);
      load();
    } catch (err: any) {
      toast({ title: "Gagal hapus", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Tersalin!", description: `${label} disalin.` });
  };

  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.serverName.toLowerCase().includes(q) ||
      String(o.id).includes(q) ||
      (o.resellerName?.toLowerCase().includes(q) ?? false);
    const matchFilter = filter === "all" || o.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-4">
      {showCreateModal && (
        <CreateServerModal
          token={token}
          createEndpoint="/admin/orders-new"
          packagesEndpoint="/admin/packages"
          resellersEndpoint="/admin/resellers"
          accentColor="blue"
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => { setShowCreateModal(false); load(); }}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Cari nama, email, server, ID, reseller..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-sm font-semibold transition-all shadow-[0_0_12px_rgba(0,255,255,0.15)] hover:shadow-[0_0_20px_rgba(0,255,255,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Buat Server</span>
          </button>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="pl-8 pr-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="approved">Aktif</option>
              <option value="pending">Pending</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-muted-foreground hover:text-white hover:bg-white/10 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Count */}
      <p className="text-xs text-muted-foreground">
        Menampilkan <span className="text-white font-medium">{filtered.length}</span> dari {orders.length} pesanan
      </p>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center text-muted-foreground border border-white/10">
          {search || filter !== "all" ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan masuk."}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((order) => {
            const cfg = statusCfg[order.status];
            const isExpanded = expandedId === order.id;
            const isLoaded = loadingId === order.id;

            return (
              <div key={order.id} className="glass-panel rounded-2xl overflow-hidden border border-white/10">
                {/* Row header */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-white/[0.02] transition-colors"
                >
                  {/* ID */}
                  <span className="text-xs font-mono text-zinc-500 w-8 shrink-0">#{order.id}</span>

                  {/* Server + customer */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white font-semibold text-sm">{order.serverName}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold border", cfg.cls)}>
                        {cfg.label}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5 truncate">
                      {order.customerName} · {order.customerEmail} ·{" "}
                      <span className="text-primary/70">{order.package.name}</span>
                      {order.resellerName && (
                        <span className="text-secondary/70"> · {order.resellerName}</span>
                      )}
                    </div>
                  </div>

                  {/* Date */}
                  <span className="text-xs text-zinc-600 shrink-0 hidden sm:block">
                    {format(new Date(order.createdAt), "d MMM yy", { locale: id })}
                  </span>

                  {/* Quick actions for pending */}
                  {order.status === "pending" && (
                    <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => approve(order)}
                        disabled={isLoaded}
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                        title="Setujui"
                      >
                        {isLoaded ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => reject(order)}
                        disabled={isLoaded}
                        className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                        title="Tolak"
                      >
                        {isLoaded ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                      </button>
                    </div>
                  )}

                  <ChevronDown className={cn("w-4 h-4 text-zinc-600 shrink-0 transition-transform", isExpanded && "rotate-180")} />
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-white/5 p-4 space-y-4">
                    {/* Info grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-zinc-500 mb-0.5">Nama Pelanggan</p>
                        <p className="text-white font-medium">{order.customerName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-0.5">WhatsApp</p>
                        <p className="text-white">{order.customerWhatsapp || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-0.5">Tanggal Order</p>
                        <p className="text-white">{format(new Date(order.createdAt), "d MMM yyyy, HH:mm", { locale: id })}</p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-0.5">Paket</p>
                        <p className="text-white">{order.package.name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-0.5">Reseller</p>
                        <p className="text-white">{order.resellerName ? `${order.resellerName} (@${order.resellerUsername})` : "-"}</p>
                      </div>
                      {order.pterodactylServerId && (
                        <div>
                          <p className="text-xs text-zinc-500 mb-0.5">Ptero Server ID</p>
                          <p className="text-white font-mono">#{order.pterodactylServerId}</p>
                        </div>
                      )}
                    </div>

                    {/* Credentials section for approved */}
                    {order.status === "approved" && order.pterodactylServerUuid && (
                      <div className="bg-black/30 rounded-xl p-4 border border-emerald-500/20 space-y-3">
                        <p className="text-xs font-bold text-emerald-400 mb-2">Kredensial Pterodactyl</p>

                        {/* Email */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-zinc-500">Email</p>
                            <code className="text-sm text-white font-mono">{order.customerEmail}</code>
                          </div>
                          <button onClick={() => copy(order.customerEmail, "Email")} className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Password */}
                        {order.pterodactylUserPassword && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-zinc-500">Password</p>
                              <code className="text-sm text-emerald-400 font-mono tracking-wider">
                                {showPass[order.id] ? order.pterodactylUserPassword : "•".repeat(order.pterodactylUserPassword.length)}
                              </code>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button onClick={() => setShowPass(p => ({ ...p, [order.id]: !p[order.id] }))} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                {showPass[order.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button onClick={() => copy(order.pterodactylUserPassword!, "Password")} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* UUID */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-zinc-500">UUID Server</p>
                            <code className="text-xs text-zinc-400 font-mono truncate block">{order.pterodactylServerUuid}</code>
                          </div>
                          <button onClick={() => copy(order.pterodactylServerUuid!, "UUID")} className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Link to server */}
                        <a
                          href={`${PANEL_URL}/server/${order.pterodactylServerUuid.split("-")[0]}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 text-xs text-primary hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Buka server di panel Pterodactyl
                        </a>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 flex-wrap pt-1 border-t border-white/5">
                      {order.status === "pending" && (
                        <>
                          <button
                            onClick={() => approve(order)}
                            disabled={isLoaded}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                          >
                            {isLoaded ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            Setujui & Buat Server
                          </button>
                          <button
                            onClick={() => reject(order)}
                            disabled={isLoaded}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                          >
                            {isLoaded ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                            Tolak
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => remove(order)}
                        disabled={isLoaded}
                        className="flex items-center gap-2 px-4 py-2 bg-red-900/20 hover:bg-red-900/30 text-red-500 border border-red-900/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50 ml-auto"
                      >
                        <Trash2 className="w-4 h-4" /> Hapus Pesanan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
