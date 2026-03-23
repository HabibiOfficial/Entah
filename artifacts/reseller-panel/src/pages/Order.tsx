import { useGetPackage, useCreateOrder } from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatRupiah, cn } from "@/lib/utils";
import { PaymentInfo } from "@/components/ui/PaymentInfo";
import {
  Server, ArrowLeft, ShieldCheck, Mail, User, Phone, StickyNote,
  Loader2, CheckCircle2, ClipboardList, ArrowRight
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const orderSchema = z.object({
  customerName: z.string().min(3, "Nama minimal 3 karakter"),
  customerEmail: z.string().email("Format email tidak valid"),
  customerWhatsapp: z.string().optional(),
  serverName: z.string().min(3, "Nama server minimal 3 karakter").max(30, "Maksimal 30 karakter"),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

interface SuccessOrder { id: number; status: string }

export function Order() {
  const [, params] = useRoute("/order/:id");
  const packageId = params?.id ? parseInt(params.id, 10) : 0;
  const { toast } = useToast();
  const [successOrder, setSuccessOrder] = useState<SuccessOrder | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: pkg, isLoading: isLoadingPkg } = useGetPackage(packageId, {
    query: { enabled: packageId > 0 } as any
  });

  const { mutate: createOrder, isPending } = useCreateOrder({
    mutation: {
      onSuccess: (data: { id: number; status: string }) => {
        setSuccessOrder({ id: data.id, status: data.status });
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
      onError: (error: unknown) => {
        toast({
          title: "Gagal membuat pesanan",
          description: (error as Record<string, string>)?.error || "Terjadi kesalahan yang tidak terduga.",
          variant: "destructive"
        });
      }
    }
  });

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: { customerName: "", customerEmail: "", customerWhatsapp: "", serverName: "", notes: "" },
  });

  const onSubmit = (data: OrderFormValues) => {
    if (!pkg) return;
    createOrder({ data: { packageId: pkg.id, ...data } });
  };

  if (!packageId) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4 text-white">Paket tidak ditemukan</h2>
          <Link href="/#packages" className="text-primary hover:underline">Kembali ke Pilihan Paket</Link>
        </div>
      </div>
    );
  }

  // ── Success State ───────────────────────────────────────────
  if (successOrder) {
    const isApproved = successOrder.status === "approved";
    return (
      <PageTransition className="pt-24 pb-20 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl overflow-hidden">
          {/* Header */}
          <div className={cn(
            "p-8 text-center",
            isApproved ? "bg-emerald-500/10" : "bg-amber-400/10"
          )}>
            {isApproved ? (
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
            ) : (
              <ClipboardList className="w-16 h-16 text-amber-400 mx-auto mb-4" />
            )}
            <h1 className="text-2xl md:text-3xl font-display font-bold text-white mb-2">
              {isApproved ? "Server Berhasil Dibuat!" : "Pesanan Diterima!"}
            </h1>
            <p className="text-zinc-300 text-sm max-w-md mx-auto">
              {isApproved
                ? "Server Anda sudah aktif. Lihat detail & kredensial di halaman status."
                : "Pesanan berhasil dibuat. Silakan lakukan pembayaran untuk mengaktifkan server Anda."}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20">
              <span className="text-sm text-zinc-300">ID Pesanan:</span>
              <span className="font-mono font-bold text-white text-lg">#{successOrder.id}</span>
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-6">
            {/* Payment info for pending orders */}
            {!isApproved && (
              <div className="glass-card rounded-2xl p-5 border border-white/8">
                <PaymentInfo orderId={successOrder.id} />
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href={`/status/${successOrder.id}`}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all shadow-md shadow-primary/20"
              >
                Lihat Status Pesanan <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/#packages"
                className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all border border-white/10 font-medium"
              >
                Lihat Paket Lain
              </Link>
            </div>

            <p className="text-center text-xs text-zinc-500">
              Simpan ID pesanan Anda untuk melacak status server.
            </p>
          </div>
        </div>
      </PageTransition>
    );
  }

  // ── Form ───────────────────────────────────────────────────
  return (
    <PageTransition className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <Link href="/#packages" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Pilihan Paket
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Package Summary */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 rounded-3xl sticky top-28 space-y-5">
            <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              Ringkasan Pesanan
            </h2>

            {isLoadingPkg ? (
              <LoadingSpinner />
            ) : pkg ? (
              <>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <h3 className="font-bold text-lg text-white mb-1">{pkg.name}</h3>
                  <div className="text-2xl font-display font-bold text-primary mb-4">
                    {formatRupiah(pkg.pricePerMonth)}<span className="text-sm text-muted-foreground font-normal">/bln</span>
                  </div>
                  <ul className="space-y-3 text-sm text-zinc-300">
                    <li className="flex justify-between">
                      <span className="text-muted-foreground">RAM</span>
                      <span className="font-medium text-white">{pkg.isUnlimited ? "Unlimited" : `${pkg.ramMb / 1024} GB`}</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-muted-foreground">CPU</span>
                      <span className="font-medium text-white">{pkg.cpuPercent}%</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-muted-foreground">Storage</span>
                      <span className="font-medium text-white">{pkg.diskMb / 1024} GB</span>
                    </li>
                  </ul>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-300 text-sm">
                  <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
                  <p>Pesanan akan diproses setelah pembayaran dikonfirmasi admin.</p>
                </div>
              </>
            ) : (
              <p className="text-destructive">Paket tidak ditemukan.</p>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-6 md:p-10 rounded-3xl">
            <h2 className="text-2xl font-display font-bold text-white mb-2">Detail Pendaftaran</h2>
            <p className="text-muted-foreground mb-8">Isi data di bawah ini. Server akan aktif setelah pembayaran diverifikasi admin.</p>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nama Lengkap *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input {...form.register("customerName")}
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all", form.formState.errors.customerName && "border-destructive")}
                      placeholder="John Doe" />
                  </div>
                  {form.formState.errors.customerName && <p className="text-xs text-destructive">{form.formState.errors.customerName.message}</p>}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Alamat Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input type="email" {...form.register("customerEmail")}
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all", form.formState.errors.customerEmail && "border-destructive")}
                      placeholder="john@example.com" />
                  </div>
                  {form.formState.errors.customerEmail && <p className="text-xs text-destructive">{form.formState.errors.customerEmail.message}</p>}
                </div>

                {/* WhatsApp */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nomor WhatsApp (Opsional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input {...form.register("customerWhatsapp")}
                      className="w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="08123456789" />
                  </div>
                </div>

                {/* Server Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nama Server *</label>
                  <div className="relative">
                    <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input {...form.register("serverName")}
                      className={cn("w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all", form.formState.errors.serverName && "border-destructive")}
                      placeholder="MyGameServer" maxLength={30} />
                  </div>
                  {form.formState.errors.serverName && <p className="text-xs text-destructive">{form.formState.errors.serverName.message}</p>}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Catatan Tambahan (Opsional)</label>
                <div className="relative">
                  <StickyNote className="absolute top-3 left-3 w-5 h-5 text-zinc-500" />
                  <textarea {...form.register("notes")} rows={4}
                    className="w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                    placeholder="Informasi tambahan untuk admin..." />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3">
                <button type="submit" disabled={isPending || !pkg}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-white bg-primary hover:bg-primary/90 shadow-[0_0_20px_rgba(0,255,255,0.2)] hover:shadow-[0_0_30px_rgba(0,255,255,0.4)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />Memproses...</>
                  ) : (
                    "Buat Pesanan"
                  )}
                </button>
                <p className="text-xs text-zinc-500 self-center">Dengan memesan, Anda menyetujui ketentuan layanan kami.</p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
