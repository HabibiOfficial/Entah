import { useGetPackage, useCreateOrder } from "@workspace/api-client-react";
import { useRoute, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatRupiah, cn } from "@/lib/utils";
import { Server, ArrowLeft, ShieldCheck, Mail, User, Phone, StickyNote } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const orderSchema = z.object({
  customerName: z.string().min(3, "Nama minimal 3 karakter"),
  customerEmail: z.string().email("Format email tidak valid"),
  customerWhatsapp: z.string().optional(),
  serverName: z.string().min(3, "Nama server minimal 3 karakter").max(30, "Maksimal 30 karakter"),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

export function Order() {
  const [, params] = useRoute("/order/:id");
  const packageId = params?.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: pkg, isLoading: isLoadingPkg } = useGetPackage(packageId, {
    query: { enabled: packageId > 0 }
  });

  const { mutate: createOrder, isPending } = useCreateOrder({
    mutation: {
      onSuccess: (data) => {
        if (data.status === "approved") {
          toast({
            title: "✅ Server Berhasil Dibuat!",
            description: "Server Anda sudah aktif. Lihat kredensial login di halaman status.",
          });
        } else {
          toast({
            title: "Pesanan Diterima",
            description: "Server sedang diproses. Periksa status pesanan beberapa saat lagi.",
          });
        }
        setLocation(`/status/${data.id}`);
      },
      onError: (error) => {
        toast({
          title: "Gagal membuat pesanan",
          description: (error as any)?.error || "Terjadi kesalahan yang tidak terduga.",
          variant: "destructive"
        });
      }
    }
  });

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerWhatsapp: "",
      serverName: "",
      notes: "",
    },
  });

  const onSubmit = (data: OrderFormValues) => {
    if (!pkg) return;
    createOrder({
      data: {
        packageId: pkg.id,
        ...data
      }
    });
  };

  if (!packageId) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4 text-white">Paket tidak ditemukan</h2>
          <Link href="/" className="text-primary hover:underline">Kembali ke Beranda</Link>
        </div>
      </div>
    );
  }

  return (
    <PageTransition className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Pilihan Paket
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Package Summary */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 rounded-3xl sticky top-28">
            <h2 className="text-xl font-display font-bold text-white mb-6 flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              Ringkasan Pesanan
            </h2>
            
            {isLoadingPkg ? (
              <LoadingSpinner />
            ) : pkg ? (
              <div className="space-y-6">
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
                
                <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm">
                  <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>Pesanan akan direview oleh admin. Server akan otomatis terbuat setelah disetujui.</p>
                </div>
              </div>
            ) : (
              <p className="text-destructive">Paket tidak ditemukan.</p>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-6 md:p-10 rounded-3xl">
            <h2 className="text-2xl font-display font-bold text-white mb-2">Detail Pendaftaran</h2>
            <p className="text-muted-foreground mb-8">Silakan lengkapi data di bawah ini untuk membuat server Anda.</p>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nama Lengkap *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                      <User className="w-5 h-5" />
                    </div>
                    <input
                      {...form.register("customerName")}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all",
                        form.formState.errors.customerName && "border-destructive focus:ring-destructive/50"
                      )}
                      placeholder="John Doe"
                    />
                  </div>
                  {form.formState.errors.customerName && (
                    <p className="text-xs text-destructive">{form.formState.errors.customerName.message}</p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Alamat Email *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                      <Mail className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      {...form.register("customerEmail")}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all",
                        form.formState.errors.customerEmail && "border-destructive focus:ring-destructive/50"
                      )}
                      placeholder="john@example.com"
                    />
                  </div>
                  {form.formState.errors.customerEmail && (
                    <p className="text-xs text-destructive">{form.formState.errors.customerEmail.message}</p>
                  )}
                </div>

                {/* WhatsApp */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nomor WhatsApp (Opsional)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                      <Phone className="w-5 h-5" />
                    </div>
                    <input
                      {...form.register("customerWhatsapp")}
                      className="w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="08123456789"
                    />
                  </div>
                </div>

                {/* Server Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Nama Server *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                      <Server className="w-5 h-5" />
                    </div>
                    <input
                      {...form.register("serverName")}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all",
                        form.formState.errors.serverName && "border-destructive focus:ring-destructive/50"
                      )}
                      placeholder="My Awesome Server"
                    />
                  </div>
                  {form.formState.errors.serverName && (
                    <p className="text-xs text-destructive">{form.formState.errors.serverName.message}</p>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Catatan Tambahan (Opsional)</label>
                <div className="relative">
                  <div className="absolute top-3 left-3 pointer-events-none text-muted-foreground">
                    <StickyNote className="w-5 h-5" />
                  </div>
                  <textarea
                    {...form.register("notes")}
                    rows={4}
                    className="w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                    placeholder="Informasi tambahan untuk admin..."
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <button
                  type="submit"
                  disabled={isPending || !pkg}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-background bg-primary hover:bg-primary/90 shadow-[0_0_20px_rgba(0,255,255,0.2)] hover:shadow-[0_0_30px_rgba(0,255,255,0.4)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Membuat Server... (mohon tunggu)
                    </>
                  ) : (
                    "Buat Pesanan & Aktifkan Server"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

import { Loader2 } from "lucide-react";
