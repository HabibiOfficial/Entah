import { useState, useEffect } from "react";
import { X, Server, User, Mail, Phone, StickyNote, Zap, CheckCircle, Copy, ExternalLink } from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const PANEL_URL = "https://panel-private.habibimarket.dpdns.org";

interface Pkg { id: number; name: string; pricePerMonth: number; ramMb: number; diskMb: number; cpuPercent: number; isUnlimited: boolean; isActive: boolean }
interface Reseller { id: number; username: string; name: string }

interface CreateServerModalProps {
  token: string;
  createEndpoint: string;
  packagesEndpoint: string;
  resellersEndpoint?: string;
  accentColor?: "blue" | "amber";
  onClose: () => void;
  onSuccess: () => void;
}

interface Result { orderId: number; serverUuid: string; password: string; packageName: string }

export function CreateServerModal({
  token, createEndpoint, packagesEndpoint,
  resellersEndpoint, accentColor = "blue",
  onClose, onSuccess,
}: CreateServerModalProps) {
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [form, setForm] = useState({
    packageId: "", customerName: "", customerEmail: "",
    customerWhatsapp: "", serverName: "", notes: "", resellerId: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const { toast } = useToast();

  const accent = accentColor === "amber"
    ? { ring: "focus:ring-amber-400/40 focus:border-amber-400", btn: "bg-amber-400 hover:bg-amber-400/90 text-black", badge: "text-amber-400" }
    : { ring: "focus:ring-primary/40 focus:border-primary", btn: "bg-primary hover:bg-primary/90 text-white", badge: "text-primary" };

  const api = async (path: string, options: RequestInit = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || "Request gagal");
    return data;
  };

  useEffect(() => {
    api(packagesEndpoint).then((data: Pkg[]) => setPackages(data.filter((p) => p.isActive))).catch(() => {});
    if (resellersEndpoint) {
      api(resellersEndpoint).then(setResellers).catch(() => {});
    }
  }, []);

  const set = (key: keyof typeof form, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.packageId || !form.customerName || !form.customerEmail || !form.serverName) {
      toast({ title: "Lengkapi form", description: "Paket, nama, email, dan nama server wajib diisi.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const body: Record<string, any> = {
        packageId: Number(form.packageId),
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerWhatsapp: form.customerWhatsapp || undefined,
        serverName: form.serverName.trim(),
        notes: form.notes || undefined,
      };
      if (form.resellerId) body.resellerId = Number(form.resellerId);
      const res = await api(createEndpoint, { method: "POST", body: JSON.stringify(body) });
      setResult(res);
      onSuccess();
    } catch (err: any) {
      toast({ title: "Gagal membuat server", description: err.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Tersalin!", description: `${label} disalin.`, duration: 1500 });
  };

  const selectedPkg = packages.find((p) => p.id === Number(form.packageId));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-2xl glass-panel rounded-3xl border border-white/10 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", accentColor === "amber" ? "bg-amber-400/15" : "bg-primary/15")}>
              <Zap className={cn("w-4 h-4", accent.badge)} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Buat Server Baru</h2>
              <p className="text-xs text-muted-foreground">Server langsung aktif setelah dibuat.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-muted-foreground hover:text-white hover:bg-white/10 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {result ? (
            /* ── Success screen ── */
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-bold text-white">Server berhasil dibuat!</p>
                  <p className="text-sm text-muted-foreground">Paket: {result.packageName} · Order #{result.orderId}</p>
                </div>
              </div>

              <div className="space-y-3 bg-black/30 rounded-2xl p-5 border border-white/10">
                <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3">Kredensial Pterodactyl</p>
                {[
                  { label: "Panel URL", val: PANEL_URL },
                  { label: "UUID Server", val: result.serverUuid },
                  { label: "Password", val: result.password, isPass: true },
                ].map((f) => (
                  <div key={f.label} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-500 mb-0.5">{f.label}</p>
                      <code className={cn("text-sm font-mono truncate block", f.isPass ? "text-emerald-400" : "text-white")}>{f.val}</code>
                    </div>
                    <button onClick={() => copy(f.val, f.label)}
                      className="shrink-0 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <a href={`${PANEL_URL}/server/${result.serverUuid.split("-")[0]}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-primary hover:underline mt-2">
                  <ExternalLink className="w-3.5 h-3.5" /> Buka di panel Pterodactyl
                </a>
              </div>

              <button onClick={onClose}
                className={cn("w-full py-3 rounded-xl font-bold transition-all", accent.btn)}>
                Selesai
              </button>
            </div>
          ) : (
            /* ── Form ── */
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Pilih Paket */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Paket *</label>
                <select
                  value={form.packageId} onChange={(e) => set("packageId", e.target.value)} required
                  className={cn("w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 transition-all text-sm", accent.ring, !form.packageId && "text-zinc-500")}
                >
                  <option value="" disabled>-- Pilih paket --</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatRupiah(p.pricePerMonth)}/bln
                    </option>
                  ))}
                </select>
                {selectedPkg && (
                  <div className="mt-2 flex gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-blue-400/10 text-blue-400 text-xs border border-blue-400/20">
                      {selectedPkg.isUnlimited ? "∞ RAM" : `${selectedPkg.ramMb >= 1024 ? selectedPkg.ramMb / 1024 + "GB" : selectedPkg.ramMb + "MB"} RAM`}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-purple-400/10 text-purple-400 text-xs border border-purple-400/20">
                      {Math.round(selectedPkg.diskMb / 1024)}GB Disk
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-orange-400/10 text-orange-400 text-xs border border-orange-400/20">
                      {selectedPkg.cpuPercent}% CPU
                    </span>
                  </div>
                )}
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Nama Pelanggan *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="text" value={form.customerName} onChange={(e) => set("customerName", e.target.value)}
                      placeholder="John Doe" required
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all text-sm", accent.ring)} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Email Pelanggan *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="email" value={form.customerEmail} onChange={(e) => set("customerEmail", e.target.value)}
                      placeholder="john@example.com" required
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all text-sm", accent.ring)} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">WhatsApp (Opsional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="text" value={form.customerWhatsapp} onChange={(e) => set("customerWhatsapp", e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all text-sm", accent.ring)} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Nama Server *</label>
                  <div className="relative">
                    <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="text" value={form.serverName} onChange={(e) => set("serverName", e.target.value)}
                      placeholder="MyGameServer" required maxLength={30}
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all text-sm", accent.ring)} />
                  </div>
                </div>
              </div>

              {/* Reseller (opsional) */}
              {resellersEndpoint && resellers.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Reseller (Opsional)</label>
                  <select value={form.resellerId} onChange={(e) => set("resellerId", e.target.value)}
                    className={cn("w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 transition-all text-sm", accent.ring)}>
                    <option value="">-- Tanpa reseller --</option>
                    {resellers.map((r) => (
                      <option key={r.id} value={r.id}>@{r.username} — {r.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Catatan (Opsional)</label>
                <div className="relative">
                  <StickyNote className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
                  <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)}
                    rows={3} placeholder="Catatan tambahan..."
                    className={cn("w-full pl-10 pr-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all text-sm resize-none", accent.ring)} />
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2 border-t border-white/10">
                <button type="submit" disabled={isSubmitting}
                  className={cn("flex-1 py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed", accent.btn)}>
                  {isSubmitting ? (
                    <><span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />Membuat server...</>
                  ) : (
                    <><Zap className="w-4 h-4" />Buat Server Sekarang</>
                  )}
                </button>
                <button type="button" onClick={onClose}
                  className="px-5 py-3.5 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all text-sm font-medium">
                  Batal
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
