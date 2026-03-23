import { useState, useEffect } from "react";
import { Users, Plus, Trash2, ToggleLeft, ToggleRight, X, Eye, EyeOff } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Reseller {
  id: number;
  username: string;
  name: string;
  whatsapp: string | null;
  isActive: boolean;
  createdAt: string;
}

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface ResellersTabProps { token: string; adminId: number }

export function ResellersTab({ token }: ResellersTabProps) {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "", whatsapp: "" });
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  async function apiRequest(path: string, options: RequestInit = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...authHeaders, ...options.headers },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || "Request gagal");
    return data;
  }

  const loadResellers = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest("/admin/resellers");
      setResellers(data);
    } catch (err: any) {
      toast({ title: "Gagal memuat data", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadResellers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await apiRequest("/admin/resellers", {
        method: "POST",
        body: JSON.stringify({
          username: form.username,
          password: form.password,
          name: form.name,
          whatsapp: form.whatsapp || null,
        }),
      });
      toast({ title: "Berhasil!", description: `Akun reseller ${form.username} telah dibuat.` });
      setForm({ username: "", password: "", name: "", whatsapp: "" });
      setShowForm(false);
      loadResellers();
    } catch (err: any) {
      toast({ title: "Gagal membuat reseller", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (reseller: Reseller) => {
    try {
      await apiRequest(`/admin/resellers/${reseller.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !reseller.isActive }),
      });
      toast({
        title: reseller.isActive ? "Reseller dinonaktifkan" : "Reseller diaktifkan",
        description: `${reseller.name} berhasil diupdate.`,
      });
      loadResellers();
    } catch (err: any) {
      toast({ title: "Gagal update", description: err.message, variant: "destructive" });
    }
  };

  const deleteReseller = async (reseller: Reseller) => {
    if (!confirm(`Yakin hapus reseller "${reseller.name}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    try {
      await apiRequest(`/admin/resellers/${reseller.id}`, { method: "DELETE" });
      toast({ title: "Berhasil dihapus", description: `${reseller.name} telah dihapus.` });
      loadResellers();
    } catch (err: any) {
      toast({ title: "Gagal hapus", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Manajemen Reseller</h2>
          <p className="text-sm text-muted-foreground">Kelola akun reseller yang bisa login dan order.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 rounded-xl font-medium transition-all text-sm"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Batal" : "Tambah Reseller"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass-panel p-6 rounded-2xl border border-primary/20 space-y-4">
          <h3 className="font-bold text-white">Buat Akun Reseller Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Username *</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
                placeholder="contoh: reseller2"
                required
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 6 karakter"
                  required
                  className="w-full px-4 py-2.5 pr-10 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Nama Lengkap *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama reseller"
                required
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">WhatsApp (opsional)</label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="08xxxxxxxxxx"
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-primary hover:bg-primary/90 disabled:opacity-60 text-white font-bold rounded-xl transition-all text-sm flex items-center gap-2"
            >
              {isSaving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Buat Akun
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">Memuat data...</div>
        ) : resellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Users className="w-12 h-12 text-zinc-700" />
            <p className="text-muted-foreground">Belum ada akun reseller.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Username</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Nama</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">WhatsApp</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Dibuat</th>
                  <th className="px-6 py-4 text-left text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-right text-xs text-muted-foreground font-medium uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {resellers.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-mono text-primary font-medium">{r.username}</td>
                    <td className="px-6 py-4 text-white">{r.name}</td>
                    <td className="px-6 py-4 text-muted-foreground">{r.whatsapp || "-"}</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">
                      {format(new Date(r.createdAt), "d MMM yyyy", { locale: id })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-bold border",
                        r.isActive
                          ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20"
                          : "bg-red-400/10 text-red-400 border-red-400/20"
                      )}>
                        {r.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => toggleActive(r)}
                          className={cn(
                            "p-2 rounded-lg transition-colors",
                            r.isActive
                              ? "text-emerald-400 hover:bg-emerald-400/10"
                              : "text-zinc-500 hover:bg-white/10"
                          )}
                          title={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                        >
                          {r.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        </button>
                        <button
                          onClick={() => deleteReseller(r)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors"
                          title="Hapus reseller"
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
