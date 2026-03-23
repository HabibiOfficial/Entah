import { useGetOrder } from "@workspace/api-client-react";
import { useRoute, useLocation } from "wouter";
import { useState } from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PaymentInfo } from "@/components/ui/PaymentInfo";
import { Search, ExternalLink, Clock, CheckCircle2, XCircle, Copy, Server, Calendar, Eye, EyeOff, X } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export function OrderStatus() {
  const [, params] = useRoute("/status/:id");
  const orderIdParam = params?.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const [searchInput, setSearchInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: order, isLoading, isError } = useGetOrder(orderIdParam, {
    query: { enabled: orderIdParam > 0, retry: false } as any
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setLocation(`/status/${searchInput}`);
    }
  };

  const copyToClipboard = (text: string, label = "Teks") => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Tersalin!",
      description: `${label} telah disalin ke clipboard.`,
    });
  };

  type StatusKey = "pending" | "approved" | "rejected";
  const statusConfig: Record<StatusKey, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; border: string; label: string; description: string }> = {
    pending: {
      icon: Clock,
      color: "text-yellow-400",
      bg: "bg-yellow-400/10",
      border: "border-yellow-400/20",
      label: "Menunggu Persetujuan",
      description: "Pesanan Anda sedang dalam antrean untuk direview oleh admin."
    },
    approved: {
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-400/10",
      border: "border-emerald-400/20",
      label: "Disetujui & Aktif",
      description: "Server Anda telah berhasil dibuat di panel Pterodactyl."
    },
    rejected: {
      icon: XCircle,
      color: "text-red-400",
      bg: "bg-red-400/10",
      border: "border-red-400/20",
      label: "Ditolak",
      description: "Mohon maaf, pesanan Anda tidak dapat diproses saat ini."
    }
  };
  const orderStatus = (order?.status as StatusKey) ?? "pending";

  return (
    <PageTransition className="pt-24 pb-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[80vh]">
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Lacak Pesanan</h1>
        <p className="text-muted-foreground">Masukkan ID Pesanan untuk melihat status server Anda.</p>
        
        <form onSubmit={handleSearch} className="mt-8 max-w-md mx-auto relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-muted-foreground" />
          <input 
            type="number"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Contoh: 123"
            className="w-full pl-12 pr-32 py-4 bg-black/20 border border-white/10 rounded-2xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-lg"
          />
          <button 
            type="submit"
            className="absolute right-2 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors"
          >
            Cari
          </button>
        </form>
      </div>

      {orderIdParam > 0 && (
        <div className="mt-8">
          {isLoading ? (
            <div className="glass-panel p-12 rounded-3xl flex flex-col items-center justify-center">
              <LoadingSpinner size="lg" />
              <p className="mt-4 text-muted-foreground">Mencari data pesanan...</p>
            </div>
          ) : isError || !order ? (
            <div className="glass-panel p-12 rounded-3xl text-center border-destructive/30">
              <XCircle className="w-16 h-16 text-destructive mx-auto mb-4 opacity-80" />
              <h3 className="text-2xl font-bold text-white mb-2">Pesanan Tidak Ditemukan</h3>
              <p className="text-muted-foreground">Pastikan ID Pesanan yang Anda masukkan benar.</p>
            </div>
          ) : (
            <div className="glass-panel p-1 rounded-3xl overflow-hidden relative">
              {/* Tombol Tutup (X) pojok kanan atas */}
              <button
                onClick={() => setLocation("/")}
                className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-zinc-400 hover:text-white transition-all"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Status Header */}
              <div className={cn("p-8 md:p-12 text-center relative overflow-hidden", statusConfig[orderStatus].bg)}>
                <div className="relative z-10">
                  {(() => {
                    const StatusIcon = statusConfig[orderStatus].icon;
                    return <StatusIcon className={cn("w-20 h-20 mx-auto mb-6 drop-shadow-xl", statusConfig[orderStatus].color)} />;
                  })()}
                  <h2 className={cn("text-3xl font-display font-bold mb-3", statusConfig[orderStatus].color)}>
                    {statusConfig[orderStatus].label}
                  </h2>
                  <p className="text-zinc-300 max-w-lg mx-auto">
                    {statusConfig[orderStatus].description}
                  </p>
                </div>
              </div>

              {/* Payment Info for pending orders */}
              {order.status === "pending" && (
                <div className="px-8 md:px-12 py-6 border-t border-amber-400/10 bg-amber-400/5">
                  <PaymentInfo orderId={order.id} />
                </div>
              )}

              {/* Order Details */}
              <div className="p-8 md:p-12 bg-background/50 border-t border-white/5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">Informasi Pemesan</h3>
                    <dl className="space-y-4">
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">ID Pesanan</dt>
                        <dd className="text-xl font-mono text-white font-bold">#{order.id}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">Tanggal Pesanan</dt>
                        <dd className="text-white flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          {format(new Date(order.createdAt), "d MMMM yyyy, HH:mm", { locale: id })}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">Nama Pelanggan</dt>
                        <dd className="text-white">{order.customerName}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">Email</dt>
                        <dd className="text-white">{order.customerEmail}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">Informasi Server</h3>
                    <dl className="space-y-4">
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">Nama Server</dt>
                        <dd className="text-white font-medium flex items-center gap-2">
                          <Server className="w-4 h-4 text-secondary" />
                          {order.serverName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground mb-1">Paket Hosting</dt>
                        <dd className="text-white">
                          <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-medium border border-primary/20">
                            {order.package.name}
                          </span>
                        </dd>
                      </div>
                      
                      {order.status === 'approved' && order.pterodactylServerUuid && (
                        <div className="pt-4 mt-2 border-t border-white/10 space-y-3">
                          <dt className="text-sm text-primary font-bold">Kredensial Login Panel</dt>
                          
                          {/* Email */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Email / Username</p>
                            <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                              <code className="text-sm text-white font-mono truncate mr-2">{order.customerEmail}</code>
                              <button
                                onClick={() => copyToClipboard(order.customerEmail, "Email")}
                                className="shrink-0 text-muted-foreground hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Password */}
                          {order.pterodactylUserPassword && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Password</p>
                              <div className="bg-black/40 p-3 rounded-xl border border-emerald-500/30 flex items-center justify-between">
                                <code className="text-sm text-emerald-400 font-mono truncate mr-2 tracking-wider">
                                  {showPassword ? order.pterodactylUserPassword : "•".repeat(order.pterodactylUserPassword.length)}
                                </code>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="text-muted-foreground hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                                    title={showPassword ? "Sembunyikan" : "Tampilkan"}
                                  >
                                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                  <button
                                    onClick={() => copyToClipboard(order.pterodactylUserPassword!, "Password")}
                                    className="text-muted-foreground hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Server UUID */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Server UUID</p>
                            <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                              <code className="text-xs text-zinc-400 font-mono truncate mr-2">{order.pterodactylServerUuid}</code>
                              <button
                                onClick={() => copyToClipboard(order.pterodactylServerUuid!, "UUID")}
                                className="shrink-0 text-muted-foreground hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Panel URL */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">URL Panel</p>
                            <div className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                              <code className="text-sm text-blue-400 font-mono truncate mr-2">panel-private.habibimarket.dpdns.org</code>
                              <button
                                onClick={() => copyToClipboard("https://panel-private.habibimarket.dpdns.org", "URL Panel")}
                                className="shrink-0 text-muted-foreground hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Buttons */}
                          <div className="flex flex-col gap-2 pt-1">
                            <a
                              href={`https://panel-private.habibimarket.dpdns.org`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full flex items-center justify-center gap-2 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 py-3 rounded-xl font-bold transition-colors"
                            >
                              Login Panel <ExternalLink className="w-4 h-4" />
                            </a>
                            <a
                              href={`https://panel-private.habibimarket.dpdns.org/server/${order.pterodactylServerUuid.split('-')[0]}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full flex items-center justify-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 py-3 rounded-xl font-bold transition-colors"
                            >
                              Buka Server <ExternalLink className="w-4 h-4" />
                            </a>
                            <button
                              onClick={() => setLocation("/")}
                              className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 py-3 rounded-xl font-medium transition-colors mt-1"
                            >
                              <X className="w-4 h-4" /> Tutup & Kembali ke Beranda
                            </button>
                          </div>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PageTransition>
  );
}
