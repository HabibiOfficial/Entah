import { useState, useEffect, useCallback } from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Crown, LogOut, LayoutDashboard, Users, UsersRound, ShoppingBag,
  Plus, Trash2, ToggleLeft, ToggleRight, X, Eye, EyeOff, RefreshCw,
  Lock, ArrowRight, ChevronDown, ChevronRight, Server, CheckCircle,
  Clock, XCircle, Shield, Package, Pencil, HardDrive, Cpu, MemoryStick,
  DollarSign, Infinity, CreditCard, QrCode, Smartphone, Building2, MessageCircle, Banknote, GripVertical,
  Settings, Globe, Hash, Phone, Tag, FileText, Server as ServerIcon, AlertTriangle, CheckCircle2,
  TrendingUp, BarChart2, Download
} from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { CreateServerModal } from "@/components/ui/CreateServerModal";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const PANEL_URL = "https://panel-private.habibimarket.dpdns.org";

// ── Types ──────────────────────────────────────────────────────────────────────

interface AdminRow {
  id: number; username: string; name: string;
  whatsapp: string | null; isActive: boolean;
  createdAt: string; resellerCount: number;
}
interface ResellerRow {
  id: number; adminId: number | null; adminName: string | null; adminUsername: string | null;
  username: string; name: string; whatsapp: string | null; isActive: boolean; createdAt: string;
}
interface OrderRow {
  id: number; resellerId: number | null; resellerName: string | null; resellerUsername: string | null;
  adminId: number | null; adminName: string | null;
  packageId: number; packageName: string;
  customerName: string; customerEmail: string; customerWhatsapp: string | null;
  serverName: string; status: string;
  pterodactylServerId: number | null; pterodactylServerUuid: string | null;
  pterodactylUserPassword: string | null; notes: string | null; createdAt: string;
}
interface OwnerStats {
  totalAdmins: number; activeAdmins: number;
  totalResellers: number; activeResellers: number;
  totalOrders: number; approvedOrders: number; pendingOrders: number;
}

// ── API helper ─────────────────────────────────────────────────────────────────

function makeApi(token: string) {
  return async function api(path: string, options: RequestInit = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || "Request gagal");
    return data;
  };
}

// ── Login ─────────────────────────────────────────────────────────────────────

function OwnerLogin({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/owner-auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login gagal");
      sessionStorage.setItem("owner_token", data.token);
      onLogin(data.token);
    } catch (err: any) {
      toast({ title: "Akses ditolak", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageTransition className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-amber-400/20 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
        <div className="w-16 h-16 bg-amber-400/10 rounded-2xl flex items-center justify-center mb-6 mx-auto border border-amber-400/20">
          <Crown className="w-8 h-8 text-amber-400" />
        </div>
        <h1 className="text-2xl font-display font-bold text-white text-center mb-1">Area Owner</h1>
        <p className="text-muted-foreground text-center mb-8 text-sm">Masuk dengan password owner.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-1.5">Password Owner</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password owner"
                required
                className="w-full pl-10 pr-10 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all"
              />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-amber-400 hover:bg-amber-400/90 disabled:opacity-60 text-black font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-400/20"
          >
            {isLoading ? <span className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <><ArrowRight className="w-5 h-5" /> Masuk</>}
          </button>
        </form>
      </div>
    </PageTransition>
  );
}

// ── Stats Tab ─────────────────────────────────────────────────────────────────

function StatsSection({ token }: { token: string }) {
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const api = makeApi(token);

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setStats(await api("/owner/stats")); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (isLoading) return <LoadingSpinner size="lg" className="py-16" />;
  if (!stats) return null;

  const cards = [
    { label: "Total Admin", value: stats.totalAdmins, sub: `${stats.activeAdmins} aktif`, color: "from-amber-400 to-yellow-500", icon: Shield },
    { label: "Total Reseller", value: stats.totalResellers, sub: `${stats.activeResellers} aktif`, color: "from-blue-400 to-blue-600", icon: Users },
    { label: "Total Pesanan", value: stats.totalOrders, sub: `${stats.pendingOrders} pending`, color: "from-purple-400 to-purple-600", icon: ShoppingBag },
    { label: "Server Aktif", value: stats.approvedOrders, sub: "server berjalan", color: "from-emerald-400 to-emerald-600", icon: Server },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Overview Sistem</h2>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="glass-panel rounded-2xl p-5 border border-white/10 relative overflow-hidden">
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-5", c.color)} />
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-gradient-to-br", c.color)}>
              <c.icon className="w-5 h-5 text-white" />
            </div>
            <div className="text-3xl font-bold text-white">{c.value}</div>
            <div className="text-sm font-medium text-zinc-300 mt-0.5">{c.label}</div>
            <div className="text-xs text-muted-foreground mt-1">{c.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Admins Tab ────────────────────────────────────────────────────────────────

function AdminsSection({ token }: { token: string }) {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "", whatsapp: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPass, setResetPass] = useState("");
  const { toast } = useToast();
  const api = makeApi(token);

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setAdmins(await api("/owner/admins")); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api("/owner/admins", { method: "POST", body: JSON.stringify(form) });
      toast({ title: "Admin dibuat!", description: `Akun admin ${form.username} berhasil dibuat.` });
      setForm({ username: "", password: "", name: "", whatsapp: "" });
      setShowForm(false);
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (a: AdminRow) => {
    try {
      await api(`/owner/admins/${a.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !a.isActive }) });
      toast({ title: a.isActive ? "Dinonaktifkan" : "Diaktifkan", description: `${a.name} berhasil diupdate.` });
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    }
  };

  const deleteAdmin = async (a: AdminRow) => {
    if (!confirm(`Yakin hapus admin "${a.name}"? Semua reseller miliknya tidak akan dihapus.`)) return;
    try {
      await api(`/owner/admins/${a.id}`, { method: "DELETE" });
      toast({ title: "Dihapus", description: `Admin ${a.username} telah dihapus.` });
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetId) return;
    try {
      await api(`/owner/admins/${resetId}/reset-password`, { method: "POST", body: JSON.stringify({ password: resetPass }) });
      toast({ title: "Password direset!", description: "Password admin berhasil diganti." });
      setResetId(null);
      setResetPass("");
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Manajemen Admin</h2>
          <p className="text-sm text-muted-foreground">Kelola akun admin yang bisa mengelola reseller.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 rounded-xl font-medium transition-all text-sm"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Batal" : "Tambah Admin"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass-panel p-6 rounded-2xl border border-amber-400/20 space-y-4">
          <h3 className="font-bold text-white">Buat Akun Admin Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: "username", label: "Username *", placeholder: "contoh: admin2", type: "text" },
              { key: "password", label: "Password *", placeholder: "Min. 6 karakter", type: showPass ? "text" : "password" },
              { key: "name", label: "Nama Lengkap *", placeholder: "Nama admin", type: "text" },
              { key: "whatsapp", label: "WhatsApp (opsional)", placeholder: "08xxxxxxxxxx", type: "text" },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm text-zinc-400 mb-1.5">{f.label}</label>
                <input
                  type={f.type}
                  value={(form as any)[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: f.key === "username" ? e.target.value.toLowerCase() : e.target.value })}
                  placeholder={f.placeholder}
                  required={f.label.includes("*")}
                  className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all text-sm"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input type="checkbox" checked={showPass} onChange={(e) => setShowPass(e.target.checked)} className="accent-amber-400" />
              Tampilkan password
            </label>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-amber-400 hover:bg-amber-400/90 disabled:opacity-60 text-black font-bold rounded-xl transition-all text-sm flex items-center gap-2"
          >
            {isSaving && <span className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />}
            Buat Admin
          </button>
        </form>
      )}

      {/* Reset password modal */}
      {resetId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleResetPassword} className="w-full max-w-sm glass-panel p-6 rounded-2xl border border-amber-400/20 space-y-4">
            <h3 className="font-bold text-white">Reset Password Admin</h3>
            <input
              type="password"
              value={resetPass}
              onChange={(e) => setResetPass(e.target.value)}
              placeholder="Password baru (min. 6 karakter)"
              required
              className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
            />
            <div className="flex gap-3">
              <button type="submit" className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black font-bold rounded-xl text-sm">Simpan</button>
              <button type="button" onClick={() => { setResetId(null); setResetPass(""); }} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm">Batal</button>
            </div>
          </form>
        </div>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
        ) : admins.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Shield className="w-12 h-12 text-zinc-700" />
            <p className="text-muted-foreground">Belum ada akun admin.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Username</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Nama</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Reseller</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Dibuat</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-right text-xs text-muted-foreground font-medium uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {admins.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-mono text-amber-400 font-medium">{a.username}</td>
                    <td className="px-6 py-4 text-white">{a.name}</td>
                    <td className="px-6 py-4 text-muted-foreground">{a.resellerCount} reseller</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{format(new Date(a.createdAt), "d MMM yyyy", { locale: id })}</td>
                    <td className="px-6 py-4">
                      <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold border", a.isActive ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" : "bg-red-400/10 text-red-400 border-red-400/20")}>
                        {a.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setResetId(a.id); setResetPass(""); }}
                          className="p-2 rounded-lg text-muted-foreground hover:text-amber-400 hover:bg-amber-400/10 transition-colors"
                          title="Reset password"
                        >
                          <Lock className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleActive(a)}
                          className={cn("p-2 rounded-lg transition-colors", a.isActive ? "text-emerald-400 hover:bg-emerald-400/10" : "text-zinc-500 hover:bg-white/10")}
                          title={a.isActive ? "Nonaktifkan" : "Aktifkan"}
                        >
                          {a.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        </button>
                        <button
                          onClick={() => deleteAdmin(a)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors"
                          title="Hapus admin"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Resellers Section ─────────────────────────────────────────────────────────

function ResellersSection({ token }: { token: string }) {
  const [resellers, setResellers] = useState<ResellerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const api = makeApi(token);

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setResellers(await api("/owner/resellers")); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Semua Reseller</h2>
          <p className="text-sm text-muted-foreground">Daftar seluruh reseller dari semua admin.</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
        ) : resellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Users className="w-12 h-12 text-zinc-700" />
            <p className="text-muted-foreground">Belum ada reseller.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Reseller</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Admin</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">WhatsApp</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Dibuat</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {resellers.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-mono text-primary font-medium">{r.username}</div>
                      <div className="text-xs text-muted-foreground">{r.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      {r.adminName ? (
                        <div>
                          <div className="text-amber-400 font-medium">{r.adminUsername}</div>
                          <div className="text-xs text-muted-foreground">{r.adminName}</div>
                        </div>
                      ) : <span className="text-zinc-600 text-xs">Tanpa admin</span>}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{r.whatsapp || "-"}</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{format(new Date(r.createdAt), "d MMM yyyy", { locale: id })}</td>
                    <td className="px-6 py-4">
                      <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold border", r.isActive ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" : "bg-red-400/10 text-red-400 border-red-400/20")}>
                        {r.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Orders Section ────────────────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; cls: string }> = {
  approved: { label: "AKTIF",   cls: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" },
  pending:  { label: "PENDING", cls: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20"   },
  rejected: { label: "DITOLAK", cls: "bg-red-400/10 text-red-400 border-red-400/20"            },
};

function OrdersSection({ token }: { token: string }) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showPass, setShowPass] = useState<Record<number, boolean>>({});
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { toast } = useToast();
  const api = makeApi(token);

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setOrders(await api("/owner/orders")); }
    catch (err: any) { toast({ title: "Gagal memuat", description: err.message, variant: "destructive" }); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const approve = async (o: OrderRow) => {
    setLoadingId(o.id);
    try {
      await api(`/owner/orders/${o.id}/approve`, { method: "POST" });
      toast({ title: "Berhasil!", description: "Pesanan disetujui & server dibuat di Pterodactyl." });
      load();
    } catch (err: any) {
      toast({ title: "Gagal approve", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const reject = async (o: OrderRow) => {
    setLoadingId(o.id);
    try {
      await api(`/owner/orders/${o.id}/reject`, { method: "POST" });
      toast({ title: "Pesanan ditolak.", description: `Order #${o.id} telah ditolak.` });
      load();
    } catch (err: any) {
      toast({ title: "Gagal reject", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const remove = async (o: OrderRow) => {
    if (!confirm(`Hapus pesanan #${o.id} (${o.serverName})? Tindakan ini tidak bisa dibatalkan.`)) return;
    setLoadingId(o.id);
    try {
      await api(`/owner/orders/${o.id}`, { method: "DELETE" });
      toast({ title: "Dihapus", description: `Pesanan #${o.id} telah dihapus.` });
      setExpandedId(null);
      load();
    } catch (err: any) {
      toast({ title: "Gagal hapus", description: err.message, variant: "destructive" });
    } finally { setLoadingId(null); }
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Tersalin!", description: `${label} disalin ke clipboard.`, duration: 1500 });
  };

  const q = search.toLowerCase().trim();
  const filtered = orders.filter((o) => {
    const matchSearch = !q || [o.customerName, o.customerEmail, o.serverName, o.packageName, o.resellerUsername, o.adminName]
      .some((f) => f?.toLowerCase().includes(q));
    const matchStatus = filterStatus === "all" || o.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-5">
      {showCreateModal && (
        <CreateServerModal
          token={token}
          createEndpoint="/owner/orders-new"
          packagesEndpoint="/owner/packages"
          resellersEndpoint="/owner/resellers"
          accentColor="amber"
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => { setShowCreateModal(false); load(); }}
        />
      )}

      {/* Header & toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Semua Pesanan</h2>
          <p className="text-sm text-muted-foreground">Seluruh pesanan — owner bisa langsung approve & buat server.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all shadow-[0_0_12px_rgba(251,191,36,0.2)] hover:shadow-[0_0_20px_rgba(251,191,36,0.4)]"
          >
            <Plus className="w-4 h-4" />
            Buat Server
          </button>
          <button onClick={load} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text" placeholder="Cari nama, email, server, reseller..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </div>
        <select
          value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)}
          className="px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Aktif</option>
          <option value="rejected">Ditolak</option>
        </select>
      </div>

      <p className="text-xs text-muted-foreground">
        Menampilkan <span className="text-white font-medium">{filtered.length}</span> dari {orders.length} pesanan
      </p>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center border border-white/10">
          <ShoppingBag className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-muted-foreground">{search || filterStatus !== "all" ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan masuk."}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((o) => {
            const sc = statusConfig[o.status] || { label: o.status, cls: "bg-zinc-400/10 text-zinc-400 border-zinc-400/20" };
            const isExpanded = expandedId === o.id;
            const isBusy = loadingId === o.id;

            return (
              <div key={o.id} className="glass-panel rounded-2xl overflow-hidden border border-white/10">
                {/* Row header */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : o.id)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <span className="text-xs font-mono text-zinc-500 w-8 shrink-0">#{o.id}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white font-semibold text-sm">{o.serverName}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold border", sc.cls)}>{sc.label}</span>
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5 truncate">
                      {o.customerName} · {o.customerEmail} · <span className="text-primary/70">{o.packageName}</span>
                      {o.resellerUsername && <span className="text-secondary/60"> · @{o.resellerUsername}</span>}
                      {o.adminName && <span className="text-amber-400/60"> · {o.adminName}</span>}
                    </div>
                  </div>
                  <span className="text-xs text-zinc-600 shrink-0 hidden sm:block">
                    {format(new Date(o.createdAt), "d MMM yy", { locale: id })}
                  </span>
                  {/* Quick approve/reject for pending */}
                  {o.status === "pending" && (
                    <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => approve(o)} disabled={isBusy}
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                        title="Setujui & buat server"
                      >
                        {isBusy ? <span className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin block" /> : <CheckCircle className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => reject(o)} disabled={isBusy}
                        className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                        title="Tolak"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <ChevronDown className={cn("w-4 h-4 text-zinc-600 shrink-0 transition-transform", isExpanded && "rotate-180")} />
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-white/5 p-5 space-y-4">
                    {/* Info grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                      {[
                        { label: "Nama Pelanggan", val: o.customerName },
                        { label: "WhatsApp", val: o.customerWhatsapp || "-" },
                        { label: "Tanggal Order", val: format(new Date(o.createdAt), "d MMM yyyy, HH:mm", { locale: id }) },
                        { label: "Paket", val: o.packageName },
                        { label: "Reseller", val: o.resellerUsername ? `@${o.resellerUsername}` : "-" },
                        { label: "Admin", val: o.adminName || "-" },
                      ].map((f) => (
                        <div key={f.label}>
                          <p className="text-xs text-zinc-500 mb-0.5">{f.label}</p>
                          <p className="text-white font-medium">{f.val}</p>
                        </div>
                      ))}
                    </div>

                    {/* Credentials for approved */}
                    {o.status === "approved" && o.pterodactylServerUuid && (
                      <div className="bg-black/30 rounded-xl p-4 border border-emerald-500/20 space-y-3">
                        <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Kredensial Pterodactyl</p>

                        {[
                          { label: "Panel URL", val: PANEL_URL },
                          { label: "Email Login", val: o.customerEmail },
                          { label: "UUID Server", val: o.pterodactylServerUuid },
                        ].map((f) => (
                          <div key={f.label} className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-zinc-500">{f.label}</p>
                              <code className="text-sm text-white font-mono truncate block">{f.val}</code>
                            </div>
                            <button onClick={() => copy(f.val, f.label)}
                              className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                              <Server className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {o.pterodactylUserPassword && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-zinc-500">Password</p>
                              <code className="text-sm text-emerald-400 font-mono tracking-wider">
                                {showPass[o.id] ? o.pterodactylUserPassword : "•".repeat(Math.min(o.pterodactylUserPassword.length, 12))}
                              </code>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button onClick={() => setShowPass((p) => ({ ...p, [o.id]: !p[o.id] }))}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                {showPass[o.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button onClick={() => copy(o.pterodactylUserPassword!, "Password")}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                                <Server className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 flex-wrap pt-2 border-t border-white/5">
                      {o.status === "pending" && (
                        <>
                          <button onClick={() => approve(o)} disabled={isBusy}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50">
                            {isBusy ? <span className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                            Setujui & Buat Server
                          </button>
                          <button onClick={() => reject(o)} disabled={isBusy}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50">
                            <XCircle className="w-4 h-4" /> Tolak
                          </button>
                        </>
                      )}
                      <button onClick={() => remove(o)} disabled={isBusy}
                        className="flex items-center gap-2 px-4 py-2 bg-red-900/20 hover:bg-red-900/30 text-red-500 border border-red-900/30 rounded-xl text-sm font-medium transition-all disabled:opacity-50 ml-auto">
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

// ── Packages Section ──────────────────────────────────────────────────────────

interface PackageRow {
  id: number; name: string; description: string | null;
  ramMb: number; diskMb: number; cpuPercent: number;
  pricePerMonth: number; isUnlimited: boolean; isActive: boolean;
  eggId: number | null; nodeId: number | null; createdAt: string;
}

const emptyForm = () => ({
  name: "", description: "", ramMb: "1024", diskMb: "10240",
  cpuPercent: "100", pricePerMonth: "", isUnlimited: false,
  eggId: "15", nodeId: "2",
});

function PackagesSection({ token }: { token: string }) {
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const api = makeApi(token);

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setPackages(await api("/owner/packages")); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (p: PackageRow) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || "",
      ramMb: String(p.ramMb),
      diskMb: String(p.diskMb),
      cpuPercent: String(p.cpuPercent),
      pricePerMonth: String(p.pricePerMonth),
      isUnlimited: p.isUnlimited,
      eggId: String(p.eggId ?? 15),
      nodeId: String(p.nodeId ?? 2),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const body = {
      name: form.name,
      description: form.description,
      ramMb: form.isUnlimited ? 0 : Number(form.ramMb),
      diskMb: Number(form.diskMb),
      cpuPercent: Number(form.cpuPercent),
      pricePerMonth: Number(form.pricePerMonth),
      isUnlimited: form.isUnlimited,
      eggId: Number(form.eggId),
      nodeId: Number(form.nodeId),
    };
    try {
      if (editingId !== null) {
        await api(`/owner/packages/${editingId}`, { method: "PATCH", body: JSON.stringify(body) });
        toast({ title: "Paket diperbarui!", description: `${form.name} berhasil diupdate.` });
      } else {
        await api("/owner/packages", { method: "POST", body: JSON.stringify(body) });
        toast({ title: "Paket ditambah!", description: `${form.name} berhasil dibuat.` });
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm());
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (p: PackageRow) => {
    try {
      await api(`/owner/packages/${p.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !p.isActive }) });
      toast({ title: p.isActive ? "Dinonaktifkan" : "Diaktifkan", description: `Paket "${p.name}" diupdate.` });
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    }
  };

  const deletePackage = async (p: PackageRow) => {
    if (!confirm(`Yakin hapus paket "${p.name}"? Paket yang sudah dipakai pesanan tidak bisa dihapus.`)) return;
    try {
      await api(`/owner/packages/${p.id}`, { method: "DELETE" });
      toast({ title: "Dihapus", description: `Paket "${p.name}" telah dihapus.` });
      load();
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    }
  };

  const set = (key: keyof typeof form, val: any) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Manajemen Paket & Harga</h2>
          <p className="text-sm text-muted-foreground">Atur daftar paket dan harga yang tersedia untuk reseller.</p>
        </div>
        <button
          onClick={showForm && editingId === null ? () => setShowForm(false) : openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 rounded-xl font-medium transition-all text-sm"
        >
          {showForm && editingId === null ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm && editingId === null ? "Batal" : "Tambah Paket"}
        </button>
      </div>

      {/* Form tambah / edit */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-2xl border border-amber-400/20 space-y-5">
          <h3 className="font-bold text-white">{editingId !== null ? "Edit Paket" : "Tambah Paket Baru"}</h3>

          {/* Nama & Harga */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Nama Paket *</label>
              <input
                type="text" value={form.name} onChange={(e) => set("name", e.target.value)}
                placeholder="Contoh: Ram 2GB" required
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Harga / Bulan (Rp) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs font-medium">Rp</span>
                <input
                  type="number" value={form.pricePerMonth} onChange={(e) => set("pricePerMonth", e.target.value)}
                  placeholder="2000" required min="0"
                  className="w-full pl-10 pr-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all text-sm"
                />
              </div>
            </div>
          </div>

          {/* Unlimited toggle */}
          <label className="flex items-center gap-3 cursor-pointer w-fit">
            <div
              onClick={() => set("isUnlimited", !form.isUnlimited)}
              className={cn("w-11 h-6 rounded-full transition-all relative flex-shrink-0 border",
                form.isUnlimited ? "bg-amber-400 border-amber-400" : "bg-white/10 border-white/20"
              )}
            >
              <span className={cn("absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all",
                form.isUnlimited ? "left-5" : "left-0.5"
              )} />
            </div>
            <div>
              <span className="text-sm text-white font-medium">RAM Unlimited</span>
              <p className="text-xs text-zinc-500">Aktifkan jika paket tidak dibatasi RAM.</p>
            </div>
          </label>

          {/* Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {!form.isUnlimited && (
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">RAM (MB) *</label>
                <input
                  type="number" value={form.ramMb} onChange={(e) => set("ramMb", e.target.value)}
                  placeholder="1024" required={!form.isUnlimited} min="0"
                  className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
                />
                <p className="text-xs text-zinc-600 mt-1">1GB = 1024 MB</p>
              </div>
            )}
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Disk (MB) *</label>
              <input
                type="number" value={form.diskMb} onChange={(e) => set("diskMb", e.target.value)}
                placeholder="10240" required min="0"
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
              />
              <p className="text-xs text-zinc-600 mt-1">10GB = 10240 MB</p>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">CPU (%)</label>
              <input
                type="number" value={form.cpuPercent} onChange={(e) => set("cpuPercent", e.target.value)}
                placeholder="100" min="0"
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
              />
              <p className="text-xs text-zinc-600 mt-1">100 = 1 core penuh</p>
            </div>
          </div>

          {/* Pterodactyl config */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Egg ID (Pterodactyl)</label>
              <input
                type="number" value={form.eggId} onChange={(e) => set("eggId", e.target.value)} min="1"
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Node ID (Pterodactyl)</label>
              <input
                type="number" value={form.nodeId} onChange={(e) => set("nodeId", e.target.value)} min="1"
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-all text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit" disabled={isSaving}
              className="px-6 py-2.5 bg-amber-400 hover:bg-amber-400/90 disabled:opacity-60 text-black font-bold rounded-xl transition-all text-sm flex items-center gap-2"
            >
              {isSaving && <span className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />}
              {editingId !== null ? "Simpan Perubahan" : "Tambah Paket"}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm transition-all">
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Tabel paket */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
        ) : packages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Package className="w-12 h-12 text-zinc-700" />
            <p className="text-muted-foreground">Belum ada paket. Tambah paket pertama.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-5 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Paket</th>
                  <th className="px-5 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Harga</th>
                  <th className="px-5 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Spesifikasi</th>
                  <th className="px-5 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Egg / Node</th>
                  <th className="px-5 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</th>
                  <th className="px-5 py-4 text-right text-xs text-muted-foreground font-medium uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {packages.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {p.isUnlimited && <Infinity className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                        <span className="text-white font-medium">{p.name}</span>
                      </div>
                      {p.description && <div className="text-xs text-muted-foreground mt-0.5">{p.description}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-emerald-400">{formatRupiah(p.pricePerMonth)}</span>
                      <span className="text-xs text-muted-foreground">/bln</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-blue-400/10 text-blue-400 text-xs border border-blue-400/20">
                          {p.isUnlimited ? "∞ RAM" : `${p.ramMb >= 1024 ? `${p.ramMb / 1024}GB` : `${p.ramMb}MB`} RAM`}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-400/10 text-purple-400 text-xs border border-purple-400/20">
                          {p.diskMb >= 1024 ? `${Math.round(p.diskMb / 1024)}GB` : `${p.diskMb}MB`} Disk
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-orange-400/10 text-orange-400 text-xs border border-orange-400/20">
                          {p.cpuPercent}% CPU
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      <div>Egg: {p.eggId ?? "-"}</div>
                      <div>Node: {p.nodeId ?? "-"}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold border",
                        p.isActive ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" : "bg-red-400/10 text-red-400 border-red-400/20"
                      )}>
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(p)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-amber-400 hover:bg-amber-400/10 transition-colors" title="Edit paket">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => toggleActive(p)}
                          className={cn("p-2 rounded-lg transition-colors", p.isActive ? "text-emerald-400 hover:bg-emerald-400/10" : "text-zinc-500 hover:bg-white/10")}
                          title={p.isActive ? "Nonaktifkan" : "Aktifkan"}>
                          {p.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        </button>
                        <button onClick={() => deletePackage(p)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors" title="Hapus paket">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sales Section ─────────────────────────────────────────────────────────────

interface SaleItem {
  id: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp?: string | null;
  serverName: string;
  packageName: string;
  packagePrice: number;
  resellerName?: string | null;
  resellerUsername?: string | null;
  adminName?: string | null;
  notes?: string | null;
  createdAt: string;
}

interface SalesReport {
  summary: { totalRevenue: number; monthRevenue: number; totalApproved: number; monthApproved: number };
  topPackages: { name: string; count: number; revenue: number }[];
  sales: SaleItem[];
}

function PenjualanSection({ token }: { token: string }) {
  const api = makeApi(token);
  const { toast } = useToast();
  const [report, setReport] = useState<SalesReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setReport(await api("/owner/sales-report")); }
    catch (e: any) { toast({ title: "Gagal memuat", description: e.message, variant: "destructive" }); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ["No", "Tanggal", "Nama Customer", "Email", "WA", "Paket", "Harga", "Nama Server", "Reseller", "Admin"],
      ...report.sales.map((s, i) => [
        i + 1,
        format(new Date(s.createdAt), "dd/MM/yyyy HH:mm", { locale: id }),
        s.customerName,
        s.customerEmail,
        s.customerWhatsapp || "-",
        s.packageName,
        s.packagePrice,
        s.serverName,
        s.resellerName || "Publik",
        s.adminName || "-",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `penjualan-${new Date().toISOString().slice(0,10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = report?.sales.filter((s) =>
    !search || [s.customerName, s.customerEmail, s.packageName, s.serverName, s.resellerName ?? ""].some((f) => f.toLowerCase().includes(search.toLowerCase()))
  ) ?? [];

  if (isLoading) return <LoadingSpinner />;
  if (!report) return null;

  const { summary, topPackages } = report;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Laporan Penjualan</h2>
          <p className="text-sm text-muted-foreground">Semua pesanan yang sudah dikonfirmasi (status disetujui).</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm transition-all">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button onClick={exportCsv} disabled={!report.sales.length} className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-sm font-semibold transition-all disabled:opacity-40">
            <ArrowRight className="w-4 h-4 rotate-90" /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Pendapatan", value: formatRupiah(summary.totalRevenue), sub: "Semua waktu", color: "text-emerald-400", Icon: DollarSign, bg: "bg-emerald-400/10 border-emerald-400/20" },
          { label: "Pendapatan Bulan Ini", value: formatRupiah(summary.monthRevenue), sub: format(new Date(), "MMMM yyyy", { locale: id }), color: "text-amber-400", Icon: DollarSign, bg: "bg-amber-400/10 border-amber-400/20" },
          { label: "Total Terjual", value: summary.totalApproved.toString(), sub: "Semua waktu", color: "text-blue-400", Icon: ShoppingBag, bg: "bg-blue-400/10 border-blue-400/20" },
          { label: "Terjual Bulan Ini", value: summary.monthApproved.toString(), sub: format(new Date(), "MMMM yyyy", { locale: id }), color: "text-violet-400", Icon: ShoppingBag, bg: "bg-violet-400/10 border-violet-400/20" },
        ].map((c) => (
          <div key={c.label} className={cn("glass-card rounded-2xl p-5 border", c.bg)}>
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center mb-3", c.bg)}>
              <c.Icon className={cn("w-4 h-4", c.color)} />
            </div>
            <div className={cn("text-2xl font-display font-bold", c.color)}>{c.value}</div>
            <div className="text-xs text-zinc-500 mt-1">{c.label}</div>
            <div className="text-xs text-zinc-600">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Top Packages */}
      {topPackages.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-white/8">
          <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-400" /> Paket Terlaris
          </h3>
          <div className="space-y-2.5">
            {topPackages.map((p, i) => {
              const maxRev = topPackages[0].revenue;
              const pct = maxRev > 0 ? (p.revenue / maxRev) * 100 : 0;
              return (
                <div key={p.name} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-zinc-600 w-4">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white font-medium truncate">{p.name}</span>
                      <span className="text-emerald-400 font-bold ml-2 shrink-0">{formatRupiah(p.revenue)}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="text-xs text-zinc-500 w-12 text-right shrink-0">{p.count}x</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama customer, email, paket, server, reseller..."
          className="w-full px-4 py-2.5 pl-10 bg-black/30 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all"
        />
        <CheckCircle className="w-4 h-4 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2" />
      </div>

      {/* Sales Table */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center border border-white/8">
          <ShoppingBag className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500">{search ? "Tidak ada hasil untuk pencarian ini." : "Belum ada penjualan yang dikonfirmasi."}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs text-zinc-500">{filtered.length} transaksi ditemukan</p>
          {filtered.map((s) => (
            <div key={s.id} className="glass-card rounded-2xl border border-white/8 hover:border-white/14 transition-all overflow-hidden">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white text-sm">{s.customerName}</p>
                      <span className="text-xs text-zinc-500">#{s.id}</span>
                    </div>
                    <p className="text-xs text-zinc-400 truncate">{s.customerEmail}{s.customerWhatsapp ? ` • ${s.customerWhatsapp}` : ""}</p>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-400/10 border border-blue-400/20 text-blue-300">{s.packageName}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/8 text-zinc-400">Server: {s.serverName}</span>
                      {s.resellerName && <span className="text-xs px-2 py-0.5 rounded-full bg-violet-400/10 border border-violet-400/20 text-violet-300">Reseller: {s.resellerName}</span>}
                      {!s.resellerName && <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/8 text-zinc-500">Publik</span>}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-emerald-400 font-display font-bold text-lg">{formatRupiah(s.packagePrice)}</p>
                  <p className="text-xs text-zinc-500">{format(new Date(s.createdAt), "dd MMM yyyy, HH:mm", { locale: id })}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Products Section ──────────────────────────────────────────────────────────

const PRODUCT_CATEGORIES: { value: string; label: string; emoji: string }[] = [
  { value: "bot_wa",   label: "Bot WhatsApp",  emoji: "🤖" },
  { value: "script",   label: "Script",        emoji: "📜" },
  { value: "panel",    label: "Panel",         emoji: "🖥️" },
  { value: "tools",    label: "Tools / Alat",  emoji: "🔧" },
  { value: "game",     label: "Game",          emoji: "🎮" },
  { value: "other",    label: "Lainnya",       emoji: "📦" },
];

interface Product { id: number; name: string; description?: string | null; category: string; price: number; iconEmoji?: string | null; badge?: string | null; features: string[]; isActive: boolean; sortOrder: number }

const EMPTY_PRODUCT = { name: "", description: "", category: "bot_wa", price: 0, iconEmoji: "🤖", badge: "", features: [""], sortOrder: 0 };

function ProductsSection({ token }: { token: string }) {
  const api = makeApi(token);
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT });

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setProducts(await api("/owner/products")); }
    catch (e: any) { toast({ title: "Gagal memuat", description: e.message, variant: "destructive" }); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm({ ...EMPTY_PRODUCT }); setEditingId(null); setShowForm(true); };
  const openEdit = (p: Product) => {
    setForm({ name: p.name, description: p.description || "", category: p.category, price: p.price, iconEmoji: p.iconEmoji || "📦", badge: p.badge || "", features: p.features?.length ? p.features : [""], sortOrder: p.sortOrder });
    setEditingId(p.id); setShowForm(true);
  };

  const setF = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));
  const setFeature = (i: number, val: string) => setForm((f) => { const arr = [...f.features]; arr[i] = val; return { ...f, features: arr }; });
  const addFeature = () => setForm((f) => ({ ...f, features: [...f.features, ""] }));
  const removeFeature = (i: number) => setForm((f) => ({ ...f, features: f.features.filter((_, idx) => idx !== i) }));

  const save = async () => {
    if (!form.name.trim()) { toast({ title: "Nama wajib diisi", variant: "destructive" }); return; }
    if (!form.price || form.price <= 0) { toast({ title: "Harga harus lebih dari 0", variant: "destructive" }); return; }
    setIsSaving(true);
    try {
      const body = { ...form, price: Number(form.price), features: form.features.filter((f) => f.trim()), badge: form.badge || null, iconEmoji: form.iconEmoji || null };
      if (editingId) {
        await api(`/owner/products/${editingId}`, { method: "PATCH", body: JSON.stringify(body) });
        toast({ title: "Produk diperbarui!" });
      } else {
        await api("/owner/products", { method: "POST", body: JSON.stringify(body) });
        toast({ title: "Produk ditambahkan!" });
      }
      setShowForm(false); load();
    } catch (e: any) { toast({ title: "Gagal simpan", description: e.message, variant: "destructive" }); }
    finally { setIsSaving(false); }
  };

  const toggleActive = async (p: Product) => {
    try { await api(`/owner/products/${p.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !p.isActive }) }); load(); }
    catch (e: any) { toast({ title: "Gagal", description: e.message, variant: "destructive" }); }
  };

  const deleteProduct = async (p: Product) => {
    if (!confirm(`Hapus produk "${p.name}"?`)) return;
    try { await api(`/owner/products/${p.id}`, { method: "DELETE" }); toast({ title: "Dihapus" }); load(); }
    catch (e: any) { toast({ title: "Gagal hapus", description: e.message, variant: "destructive" }); }
  };

  const inputCls = "w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Produk Digital</h2>
          <p className="text-sm text-muted-foreground">Bot WhatsApp, script, panel, tools, dan produk lain yang kamu jual.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all">
          <Plus className="w-4 h-4" /> Tambah Produk
        </button>
      </div>

      {showForm && (
        <div className="glass-card rounded-2xl p-6 border border-amber-400/20 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white">{editingId ? "Edit Produk" : "Tambah Produk Baru"}</h3>
            <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Nama Produk *</label>
              <input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Contoh: Bot WA Premium v2" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Kategori</label>
              <select value={form.category} onChange={(e) => setF("category", e.target.value)} className={inputCls}>
                {PRODUCT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Harga (Rp) *</label>
              <input type="number" value={form.price} onChange={(e) => setF("price", e.target.value)} placeholder="25000" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Emoji Ikon</label>
              <input value={form.iconEmoji} onChange={(e) => setF("iconEmoji", e.target.value)} placeholder="🤖" className={inputCls} maxLength={4} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Badge (opsional)</label>
              <input value={form.badge} onChange={(e) => setF("badge", e.target.value)} placeholder="BARU / HOT / PROMO" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Urutan Tampil</label>
              <input type="number" value={form.sortOrder} onChange={(e) => setF("sortOrder", e.target.value)} placeholder="0" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Deskripsi</label>
              <textarea value={form.description} onChange={(e) => setF("description", e.target.value)} rows={2} placeholder="Jelaskan produk kamu secara singkat..." className={cn(inputCls, "resize-none")} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Fitur / Keunggulan (satu per baris)</label>
              <div className="space-y-2">
                {form.features.map((feat, i) => (
                  <div key={i} className="flex gap-2">
                    <input value={feat} onChange={(e) => setFeature(i, e.target.value)} placeholder={`Fitur ${i + 1}`} className={inputCls} />
                    {form.features.length > 1 && (
                      <button onClick={() => removeFeature(i)} className="p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400"><X className="w-4 h-4" /></button>
                    )}
                  </div>
                ))}
                <button onClick={addFeature} className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors mt-1">
                  <Plus className="w-3.5 h-3.5" /> Tambah fitur
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={save} disabled={isSaving} className="px-5 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all disabled:opacity-60">
              {isSaving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambahkan"}
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium transition-all">Batal</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner /> : products.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center border border-white/8">
          <Package className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500">Belum ada produk. Tambahkan bot WA, script, panel, dll.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((p) => {
            const cat = PRODUCT_CATEGORIES.find((c) => c.value === p.category);
            return (
              <div key={p.id} className={cn("glass-card rounded-2xl p-5 border flex items-start justify-between gap-4 transition-all", p.isActive ? "border-white/8" : "border-white/4 opacity-50")}>
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                    {p.iconEmoji || cat?.emoji || "📦"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <p className="font-bold text-white">{p.name}</p>
                      {p.badge && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20 font-bold">{p.badge}</span>}
                      <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", p.isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-zinc-500/10 text-zinc-500 border-zinc-500/20")}>
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className="text-amber-400 font-bold text-sm">{formatRupiah(p.price)}</p>
                    {p.description && <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">{p.description}</p>}
                    {p.features?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {p.features.slice(0, 3).map((f, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/8 text-zinc-400">{f}</span>
                        ))}
                        {p.features.length > 3 && <span className="text-xs text-zinc-600">+{p.features.length - 3} lainnya</span>}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => toggleActive(p)} title={p.isActive ? "Nonaktifkan" : "Aktifkan"} className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
                    {p.isActive ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <button onClick={() => openEdit(p)} className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-amber-400 transition-colors"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => deleteProduct(p)} className="p-2 rounded-lg hover:bg-red-500/10 text-zinc-400 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Settings Section ──────────────────────────────────────────────────────────

interface AppSettings {
  pterodactyl_url: string | null;
  default_egg_id: string | null;
  default_node_id: string | null;
  whatsapp_number: string | null;
  site_name: string | null;
  site_tagline: string | null;
}

const SETTINGS_FIELDS: { key: keyof AppSettings; label: string; placeholder: string; Icon: any; hint?: string }[] = [
  { key: "pterodactyl_url",  label: "URL Panel Pterodactyl", placeholder: "https://panel.example.com",    Icon: Globe,       hint: "URL panel Pterodactyl kamu. Ini digunakan untuk membuat server otomatis." },
  { key: "default_egg_id",   label: "Default Egg ID",        placeholder: "15",                           Icon: Hash,        hint: "ID egg default untuk server baru (bisa di-override per paket)." },
  { key: "default_node_id",  label: "Default Node ID",       placeholder: "2",                            Icon: ServerIcon,  hint: "ID node/server default untuk server baru (bisa di-override per paket)." },
  { key: "whatsapp_number",  label: "Nomor WhatsApp",        placeholder: "6281234567890",                Icon: Phone,       hint: "Nomor WA tanpa '+' dan spasi. Misal: 6281234567890" },
  { key: "site_name",        label: "Nama Situs",            placeholder: "HabibiHost",                   Icon: Tag         },
  { key: "site_tagline",     label: "Tagline Situs",         placeholder: "Server Game & VPS Performa Tinggi", Icon: FileText },
];

function SettingsSection({ token }: { token: string }) {
  const api = makeApi(token);
  const { toast } = useToast();
  const [form, setForm] = useState<AppSettings>({ pterodactyl_url: "", default_egg_id: "", default_node_id: "", whatsapp_number: "", site_name: "", site_tagline: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api("/owner/app-settings");
      setForm({
        pterodactyl_url: data.pterodactyl_url || "",
        default_egg_id: data.default_egg_id || "",
        default_node_id: data.default_node_id || "",
        whatsapp_number: data.whatsapp_number || "",
        site_name: data.site_name || "",
        site_tagline: data.site_tagline || "",
      });
    } catch (e: any) { toast({ title: "Gagal memuat", description: e.message, variant: "destructive" }); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setIsSaving(true);
    try {
      const body: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(form)) body[k] = (v as string).trim() || null;
      await api("/owner/app-settings", { method: "PATCH", body: JSON.stringify(body) });
      setSavedAt(new Date().toLocaleTimeString("id-ID"));
      toast({ title: "Pengaturan disimpan!", description: "Perubahan akan aktif mulai sekarang." });
    } catch (e: any) { toast({ title: "Gagal simpan", description: e.message, variant: "destructive" }); }
    finally { setIsSaving(false); }
  };

  const setF = (key: keyof AppSettings, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const inputCls = "w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all";

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-white">Pengaturan Server & Aplikasi</h2>
        <p className="text-sm text-muted-foreground mt-1">Konfigurasi URL Pterodactyl, default node/egg, nomor WhatsApp, dll. Berguna saat pindah server atau kena DDoS.</p>
      </div>

      <div className="glass-card rounded-2xl p-6 border border-white/8 space-y-5">
        <div className="flex items-center gap-2 pb-2 border-b border-white/8">
          <Settings className="w-4 h-4 text-amber-400" />
          <h3 className="font-bold text-white text-sm">Konfigurasi</h3>
        </div>

        {SETTINGS_FIELDS.map(({ key, label, placeholder, Icon, hint }) => (
          <div key={key}>
            <label className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1.5 font-medium">
              <Icon className="w-3.5 h-3.5" /> {label}
            </label>
            <input
              value={form[key] ?? ""}
              onChange={(e) => setF(key, e.target.value)}
              placeholder={placeholder}
              className={inputCls}
            />
            {hint && <p className="text-xs text-zinc-600 mt-1">{hint}</p>}
          </div>
        ))}

        <div className="flex items-center gap-3 pt-2">
          <button onClick={save} disabled={isSaving}
            className="px-6 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all disabled:opacity-60">
            {isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
          {savedAt && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Disimpan pukul {savedAt}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-amber-400/10 border border-amber-400/20 space-y-2">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
          <AlertTriangle className="w-4 h-4" /> Cara Pakai
        </div>
        <ul className="text-xs text-zinc-400 space-y-1.5 list-disc list-inside">
          <li>Jika panel Pterodactyl kena DDoS atau pindah domain, cukup update <strong className="text-white">URL Panel Pterodactyl</strong> di sini — semua pembuatan server otomatis akan pakai URL baru.</li>
          <li><strong className="text-white">Egg ID</strong> dan <strong className="text-white">Node ID</strong> bisa di-override per paket di tab Paket.</li>
          <li>API Key Pterodactyl diset lewat environment variable <code className="bg-black/30 px-1 rounded text-amber-300">PTERODACTYL_API_KEY</code> — tidak disimpan di sini demi keamanan.</li>
          <li>Deploy ke Vercel? Set semua environment variable di dashboard Vercel, lalu update URL di sini setelah deploy.</li>
        </ul>
      </div>
    </div>
  );
}

// ── Payment Section ───────────────────────────────────────────────────────────

const PAYMENT_TYPE_CONFIG: Record<string, { label: string; Icon: any; color: string }> = {
  qris:      { label: "QRIS",       Icon: QrCode,         color: "text-violet-400" },
  dana:      { label: "Dana",       Icon: Smartphone,     color: "text-blue-400" },
  gopay:     { label: "GoPay",      Icon: Smartphone,     color: "text-emerald-400" },
  ovo:       { label: "OVO",        Icon: Smartphone,     color: "text-purple-400" },
  shopeepay: { label: "ShopeePay",  Icon: Smartphone,     color: "text-orange-400" },
  bri:       { label: "BRI",        Icon: Building2,      color: "text-blue-500" },
  bca:       { label: "BCA",        Icon: Building2,      color: "text-sky-400" },
  bni:       { label: "BNI",        Icon: Building2,      color: "text-orange-400" },
  mandiri:   { label: "Mandiri",    Icon: Building2,      color: "text-yellow-400" },
  whatsapp:  { label: "WhatsApp",   Icon: MessageCircle,  color: "text-emerald-400" },
  other:     { label: "Lainnya",    Icon: Banknote,       color: "text-zinc-400" },
};

interface PaymentMethod { id: number; type: string; name: string; accountInfo: string; qrisImageUrl?: string | null; instructions?: string | null; isActive: boolean; sortOrder: number }

const EMPTY_PM = { type: "dana", name: "", accountInfo: "", qrisImageUrl: "", instructions: "", sortOrder: 0 };

function PaymentSection({ token }: { token: string }) {
  const api = makeApi(token);
  const { toast } = useToast();
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_PM });

  const load = useCallback(async () => {
    setIsLoading(true);
    try { setMethods(await api("/owner/payment-settings")); }
    catch (e: any) { toast({ title: "Gagal memuat", description: e.message, variant: "destructive" }); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm({ ...EMPTY_PM }); setEditingId(null); setShowForm(true); };
  const openEdit = (m: PaymentMethod) => {
    setForm({ type: m.type, name: m.name, accountInfo: m.accountInfo, qrisImageUrl: m.qrisImageUrl || "", instructions: m.instructions || "", sortOrder: m.sortOrder });
    setEditingId(m.id); setShowForm(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.accountInfo.trim()) {
      toast({ title: "Lengkapi form", description: "Nama dan nomor akun wajib diisi.", variant: "destructive" }); return;
    }
    setIsSaving(true);
    try {
      const body = { type: form.type, name: form.name.trim(), accountInfo: form.accountInfo.trim(), qrisImageUrl: form.qrisImageUrl || null, instructions: form.instructions || null, sortOrder: Number(form.sortOrder) };
      if (editingId) {
        await api(`/owner/payment-settings/${editingId}`, { method: "PATCH", body: JSON.stringify(body) });
        toast({ title: "Berhasil", description: "Metode diperbarui." });
      } else {
        await api("/owner/payment-settings", { method: "POST", body: JSON.stringify(body) });
        toast({ title: "Ditambahkan!", description: "Metode pembayaran baru ditambahkan." });
      }
      setShowForm(false); load();
    } catch (e: any) { toast({ title: "Gagal simpan", description: e.message, variant: "destructive" }); }
    finally { setIsSaving(false); }
  };

  const toggleActive = async (m: PaymentMethod) => {
    try {
      await api(`/owner/payment-settings/${m.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !m.isActive }) });
      load();
    } catch (e: any) { toast({ title: "Gagal", description: e.message, variant: "destructive" }); }
  };

  const deleteMethod = async (m: PaymentMethod) => {
    if (!confirm(`Hapus metode "${m.name}"?`)) return;
    try {
      await api(`/owner/payment-settings/${m.id}`, { method: "DELETE" });
      toast({ title: "Dihapus", description: `${m.name} dihapus.` }); load();
    } catch (e: any) { toast({ title: "Gagal hapus", description: e.message, variant: "destructive" }); }
  };

  const setF = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  const inputCls = "w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Metode Pembayaran</h2>
          <p className="text-sm text-muted-foreground">Kelola QRIS, Dana, bank transfer, dll. yang ditampilkan ke pelanggan.</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all">
          <Plus className="w-4 h-4" /> Tambah Metode
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="glass-card rounded-2xl p-6 border border-amber-400/20 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white">{editingId ? "Edit Metode" : "Tambah Metode Baru"}</h3>
            <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Jenis Pembayaran *</label>
              <select value={form.type} onChange={(e) => setF("type", e.target.value)} className={inputCls}>
                {Object.entries(PAYMENT_TYPE_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Nama Tampilan *</label>
              <input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder={`Contoh: Dana - HabibiHost`} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Nomor / Akun *</label>
              <input value={form.accountInfo} onChange={(e) => setF("accountInfo", e.target.value)} placeholder="08123456789 atau No. Rekening" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Urutan Tampil</label>
              <input type="number" value={form.sortOrder} onChange={(e) => setF("sortOrder", e.target.value)} placeholder="0" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">URL Gambar QRIS (opsional — untuk tipe QRIS)</label>
              <input value={form.qrisImageUrl} onChange={(e) => setF("qrisImageUrl", e.target.value)} placeholder="https://..." className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Instruksi Tambahan (opsional)</label>
              <textarea value={form.instructions} onChange={(e) => setF("instructions", e.target.value)} rows={2} placeholder="Contoh: A/N Habibi — BCA 123456789" className={cn(inputCls, "resize-none")} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={save} disabled={isSaving} className="px-5 py-2.5 bg-amber-400 hover:bg-amber-400/90 text-black rounded-xl text-sm font-bold transition-all disabled:opacity-60">
              {isSaving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambahkan"}
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium transition-all">Batal</button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? <LoadingSpinner /> : methods.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center border border-white/8">
          <CreditCard className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500">Belum ada metode pembayaran. Tambahkan QRIS, Dana, bank, dll.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {methods.map((m) => {
            const cfg = PAYMENT_TYPE_CONFIG[m.type] ?? PAYMENT_TYPE_CONFIG.other;
            const { Icon } = cfg;
            return (
              <div key={m.id} className={cn("glass-card rounded-2xl p-5 border flex items-center justify-between gap-4 transition-all", m.isActive ? "border-white/8" : "border-white/4 opacity-50")}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                    <Icon className={cn("w-5 h-5", cfg.color)} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white text-sm">{m.name}</p>
                      <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", m.isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-zinc-500/10 text-zinc-500 border-zinc-500/20")}>
                        {m.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className={cn("font-mono text-sm font-semibold truncate", cfg.color)}>{m.accountInfo}</p>
                    {m.instructions && <p className="text-xs text-zinc-500 mt-0.5 truncate">{m.instructions}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => toggleActive(m)} title={m.isActive ? "Nonaktifkan" : "Aktifkan"}
                    className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
                    {m.isActive ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <button onClick={() => openEdit(m)} className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-amber-400 transition-colors">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteMethod(m)} className="p-2 rounded-lg hover:bg-red-500/10 text-zinc-400 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="p-4 rounded-xl bg-blue-400/10 border border-blue-400/20 text-sm text-blue-300">
        <strong className="text-blue-400">Tips:</strong> Metode yang aktif akan ditampilkan di halaman order dan status pesanan untuk pelanggan. Urutkan dengan field "Urutan Tampil" (angka kecil = tampil duluan).
      </div>
    </div>
  );
}

// ── Owner Dashboard ───────────────────────────────────────────────────────────

type Tab = "stats" | "admins" | "resellers" | "orders" | "penjualan" | "packages" | "products" | "payment" | "app-settings";

function OwnerDashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<Tab>("stats");
  const [, setLocation] = useLocation();

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "stats",         label: "Dashboard",   icon: LayoutDashboard },
    { id: "admins",        label: "Admin",       icon: Shield },
    { id: "resellers",     label: "Reseller",    icon: Users },
    { id: "orders",        label: "Pesanan",     icon: ShoppingBag },
    { id: "penjualan",     label: "Penjualan",   icon: TrendingUp },
    { id: "packages",      label: "Paket",       icon: Package },
    { id: "products",      label: "Produk",      icon: Tag },
    { id: "payment",       label: "Pembayaran",  icon: CreditCard },
    { id: "app-settings",  label: "Pengaturan",  icon: Settings },
  ];

  const handleLogout = () => {
    onLogout();
    setLocation("/");
  };

  return (
    <PageTransition className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Crown className="w-7 h-7 text-amber-400" />
            <h1 className="text-3xl font-display font-bold text-white">Owner Panel</h1>
          </div>
          <p className="text-sm text-muted-foreground">Kontrol penuh atas seluruh sistem.</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all"
        >
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      </div>

      <div className="flex space-x-1 bg-black/40 p-1 rounded-2xl border border-white/5 mb-8 w-full md:w-auto md:inline-flex overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition-all text-sm whitespace-nowrap",
              activeTab === tab.id
                ? "bg-amber-400/20 text-amber-400 shadow-lg border border-amber-400/20"
                : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="min-h-[50vh]">
        {activeTab === "stats"        && <StatsSection token={token} />}
        {activeTab === "admins"       && <AdminsSection token={token} />}
        {activeTab === "resellers"    && <ResellersSection token={token} />}
        {activeTab === "orders"       && <OrdersSection token={token} />}
        {activeTab === "penjualan"    && <PenjualanSection token={token} />}
        {activeTab === "packages"     && <PackagesSection token={token} />}
        {activeTab === "products"     && <ProductsSection token={token} />}
        {activeTab === "payment"      && <PaymentSection token={token} />}
        {activeTab === "app-settings" && <SettingsSection token={token} />}
      </div>
    </PageTransition>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function OwnerPanel() {
  const [token, setToken] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const saved = sessionStorage.getItem("owner_token");
    if (saved) setToken(saved);
    setIsChecking(false);
  }, []);

  const handleLogin = (t: string) => setToken(t);
  const handleLogout = () => {
    sessionStorage.removeItem("owner_token");
    setToken(null);
  };

  if (isChecking) return null;
  return token
    ? <OwnerDashboard token={token} onLogout={handleLogout} />
    : <OwnerLogin onLogin={handleLogin} />;
}
