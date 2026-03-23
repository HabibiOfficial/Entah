import { useListPackages } from "@workspace/api-client-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatRupiah, cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { Server, Cpu, HardDrive, Zap, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";

export function Home() {
  const { data: packages, isLoading, error } = useListPackages();
  const { reseller } = useAuth();
  const [, setLocation] = useLocation();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <PageTransition className="pt-20 pb-20">
      {/* Hero Section */}
      <section className="relative min-h-[60vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="Hero Background"
            className="w-full h-full object-cover opacity-40 mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/80 to-background" />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center pt-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel mb-8 border-primary/30">
              <span className="flex w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm font-medium text-primary">Panel Reseller Aktif</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-display font-bold text-white mb-6 leading-tight">
              Hosting Server <br className="hidden md:block" />
              <span className="gradient-text">Performa Maksimal</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Buat server Game atau VPS kamu dalam hitungan detik. 
              Panel kontrol canggih dengan performa tinggi dan uptime 99.9%.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="#packages" className="px-8 py-4 rounded-xl font-bold text-background bg-primary hover:bg-primary/90 shadow-[0_0_30px_rgba(0,255,255,0.3)] hover:shadow-[0_0_40px_rgba(0,255,255,0.5)] transition-all duration-300 hover:-translate-y-1">
                Lihat Paket
              </a>
              <Link href="/status" className="px-8 py-4 rounded-xl font-bold text-white glass-panel hover:bg-white/10 transition-all duration-300">
                Cek Pesanan
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Packages Section */}
      <section id="packages" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Pilih Paket Server Anda</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Harga transparan, tanpa biaya tersembunyi. Server langsung aktif setelah pembayaran dikonfirmasi.
          </p>
        </div>

        {isLoading ? (
          <LoadingSpinner size="lg" />
        ) : error ? (
          <div className="text-center p-8 glass-panel rounded-2xl border-destructive/30">
            <p className="text-destructive">Gagal memuat paket. Silakan coba lagi nanti.</p>
          </div>
        ) : packages?.length === 0 ? (
          <div className="text-center p-12 glass-panel rounded-2xl">
            <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-xl font-bold text-white mb-2">Belum Ada Paket</h3>
            <p className="text-muted-foreground">Admin belum menambahkan paket hosting.</p>
          </div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {packages?.map((pkg) => (
              <motion.div key={pkg.id} variants={item} className="h-full">
                <div className={cn(
                  "relative h-full flex flex-col p-8 rounded-3xl glass-panel group transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/20",
                  pkg.isUnlimited ? "border-secondary/50 bg-secondary/5" : "hover:border-primary/50"
                )}>
                  {pkg.isUnlimited && (
                    <div className="absolute -top-4 inset-x-0 flex justify-center">
                      <span className="bg-gradient-to-r from-secondary to-primary text-white text-xs font-bold px-4 py-1 rounded-full uppercase tracking-wider shadow-lg shadow-secondary/50">
                        Paling Laris
                      </span>
                    </div>
                  )}
                  
                  <div className="mb-6">
                    <h3 className="text-2xl font-display font-bold text-white mb-2">{pkg.name}</h3>
                    {pkg.description && (
                      <p className="text-sm text-muted-foreground">{pkg.description}</p>
                    )}
                  </div>
                  
                  <div className="mb-8 flex items-baseline gap-1">
                    <span className="text-4xl font-display font-bold text-white">
                      {formatRupiah(pkg.pricePerMonth)}
                    </span>
                    <span className="text-muted-foreground">/bln</span>
                  </div>
                  
                  <div className="space-y-4 mb-8 flex-grow">
                    <div className="flex items-center gap-3 text-sm text-zinc-300">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <Zap className="w-4 h-4" />
                      </div>
                      <span className="font-medium">RAM:</span>
                      <span className="ml-auto font-bold text-white">
                        {pkg.isUnlimited ? "Unlimited" : `${pkg.ramMb / 1024} GB`}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3 text-sm text-zinc-300">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                        <Cpu className="w-4 h-4" />
                      </div>
                      <span className="font-medium">CPU:</span>
                      <span className="ml-auto font-bold text-white">{pkg.cpuPercent}%</span>
                    </div>
                    
                    <div className="flex items-center gap-3 text-sm text-zinc-300">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                        <HardDrive className="w-4 h-4" />
                      </div>
                      <span className="font-medium">Disk:</span>
                      <span className="ml-auto font-bold text-white">{pkg.diskMb / 1024} GB</span>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/10">
                    <button
                      onClick={() => reseller ? setLocation(`/order/${pkg.id}`) : setLocation("/login")}
                      className={cn(
                        "flex items-center justify-center w-full py-4 rounded-xl font-bold transition-all duration-300",
                        pkg.isUnlimited
                          ? "bg-gradient-to-r from-secondary to-primary text-white hover:shadow-lg hover:shadow-secondary/25"
                          : "bg-white/10 text-white hover:bg-primary hover:text-background"
                      )}
                    >
                      {reseller ? "Pesan Sekarang" : "Login untuk Memesan"}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>
    </PageTransition>
  );
}
