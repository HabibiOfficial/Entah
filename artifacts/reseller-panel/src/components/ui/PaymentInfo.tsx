import { useEffect, useState } from "react";
import { Copy, QrCode, Smartphone, Building2, MessageCircle, Banknote } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const BASE_URL = import.meta.env.BASE_URL;

function buildWaUrl(number: string, orderId?: number): string {
  const clean = number.replace(/\D/g, "");
  const msg = orderId
    ? `Halo Admin, saya sudah melakukan transfer untuk Pesanan #${orderId}. Mohon dikonfirmasi. Terima kasih 🙏`
    : `Halo Admin, saya ingin mengkonfirmasi pembayaran saya.`;
  return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
}

function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const clean = url.replace(/^\//, "");
  return BASE_URL.replace(/\/$/, "") + "/" + clean;
}

export interface PaymentMethod {
  id: number; type: string; name: string; accountInfo: string;
  qrisImageUrl?: string | null; instructions?: string | null;
  isActive: boolean; sortOrder: number;
}

const typeConfig: Record<string, { label: string; color: string; bg: string; Icon: any }> = {
  qris:    { label: "QRIS",    color: "text-violet-400", bg: "bg-violet-400/10 border-violet-400/20", Icon: QrCode },
  dana:    { label: "Dana",    color: "text-blue-400",   bg: "bg-blue-400/10 border-blue-400/20",     Icon: Smartphone },
  gopay:   { label: "GoPay",  color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20", Icon: Smartphone },
  ovo:     { label: "OVO",    color: "text-purple-400",  bg: "bg-purple-400/10 border-purple-400/20",  Icon: Smartphone },
  shopeepay: { label: "ShopeePay", color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/20", Icon: Smartphone },
  bri:     { label: "BRI",    color: "text-blue-500",   bg: "bg-blue-500/10 border-blue-500/20",     Icon: Building2 },
  bca:     { label: "BCA",    color: "text-sky-400",    bg: "bg-sky-400/10 border-sky-400/20",       Icon: Building2 },
  bni:     { label: "BNI",    color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/20", Icon: Building2 },
  mandiri: { label: "Mandiri", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20", Icon: Building2 },
  whatsapp:{ label: "WhatsApp", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20", Icon: MessageCircle },
};

const fallbackConfig = { label: "Transfer", color: "text-zinc-400", bg: "bg-zinc-400/10 border-zinc-400/20", Icon: Banknote };

interface Props { orderId?: number; className?: string }

export function PaymentInfo({ orderId, className }: Props) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [waNumber, setWaNumber] = useState("628131919213");
  const { toast } = useToast();

  useEffect(() => {
    fetch(`${API_BASE}/payment-settings`)
      .then((r) => r.json())
      .then((data) => { setMethods(data); setIsLoading(false); })
      .catch(() => setIsLoading(false));
    fetch(`${API_BASE}/site-settings`)
      .then((r) => r.json())
      .then((data) => { if (data?.whatsapp_number) setWaNumber(data.whatsapp_number); })
      .catch(() => {});
  }, []);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Tersalin!", description: `${label} disalin.`, duration: 1500 });
  };

  if (isLoading) return null;
  if (!methods.length) return null;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2 mb-2">
        <Banknote className="w-5 h-5 text-amber-400" />
        <h3 className="font-bold text-white text-base">Cara Pembayaran</h3>
      </div>

      {orderId && (
        <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/20 text-sm text-amber-300">
          Sertakan <span className="font-bold text-amber-400">ID Pesanan #{orderId}</span> saat transfer/konfirmasi pembayaran.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {methods.map((m) => {
          const cfg = typeConfig[m.type] ?? fallbackConfig;
          const { Icon } = cfg;
          return (
            <div key={m.id} className={cn("rounded-2xl border p-4", cfg.bg)}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border", cfg.bg)}>
                    <Icon className={cn("w-5 h-5", cfg.color)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider">{cfg.label}</p>
                    <p className="text-white font-bold text-base">{m.name}</p>
                    <p className={cn("font-mono text-sm font-semibold mt-0.5 truncate", cfg.color)}>{m.accountInfo}</p>
                  </div>
                </div>
                <button
                  onClick={() => copy(m.accountInfo, m.name)}
                  className="shrink-0 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                  title="Salin"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              {m.instructions && (
                <p className="text-xs text-zinc-400 mt-3 border-t border-white/5 pt-3">{m.instructions}</p>
              )}
              {m.qrisImageUrl && resolveAssetUrl(m.qrisImageUrl) && (
                <div className="mt-3 border-t border-white/5 pt-3">
                  <p className="text-xs text-zinc-400 mb-2">Scan QRIS di bawah:</p>
                  <img
                    src={resolveAssetUrl(m.qrisImageUrl)!}
                    alt="QRIS Code"
                    className="max-w-[200px] rounded-xl border border-white/10 mx-auto block"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* WhatsApp Confirmation Button */}
      <a
        href={buildWaUrl(waNumber, orderId)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-3 w-full py-4 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] transition-all duration-200 shadow-[0_0_20px_rgba(52,211,153,0.35)] hover:shadow-[0_0_30px_rgba(52,211,153,0.55)] group"
      >
        <MessageCircle className="w-5 h-5 text-white shrink-0 group-hover:scale-110 transition-transform" />
        <div className="text-left">
          <p className="text-white font-bold text-sm leading-tight">Sudah Transfer? Konfirmasi via WhatsApp</p>
          <p className="text-emerald-100/80 text-xs">Kirim bukti pembayaran ke admin sekarang</p>
        </div>
      </a>

      <p className="text-xs text-zinc-500 text-center pt-1">
        Setelah konfirmasi, owner akan memverifikasi dan mengaktifkan server Anda.
      </p>
    </div>
  );
}
