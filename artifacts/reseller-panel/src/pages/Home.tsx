import { useListPackages } from "@workspace/api-client-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatRupiah, cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { Server, Cpu, HardDrive, Zap, Shield, Clock, Headphones, CheckCircle, ArrowRight, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };
const stagger = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };

const features = [
  { icon: Zap, title: "Instan Aktif", desc: "Server langsung aktif setelah admin konfirmasi pesanan.", color: "text-amber-400", bg: "bg-amber-400/10" },
  { icon: Shield, title: "99.9% Uptime", desc: "Infrastruktur handal dengan jaminan uptime tinggi.", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { icon: Clock, title: "Panel 24/7", desc: "Akses panel kontrol kapan saja, dari mana saja.", color: "text-blue-400", bg: "bg-blue-400/10" },
  { icon: Headphones, title: "Support Aktif", desc: "Tim siap membantu melalui WhatsApp.", color: "text-violet-400", bg: "bg-violet-400/10" },
];

const stats = [
  { value: "99.9%", label: "Uptime" },
  { value: "< 1ms", label: "Latency" },
  { value: "24/7", label: "Support" },
  { value: "100%", label: "Kontrol Penuh" },
];

export function Home() {
  const { data: packages, isLoading, error } = useListPackages();
  const { reseller } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <PageTransition className="pt-20 pb-24">

      {/* ── Hero ── */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
        {/* Mesh gradient background */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.08] via-background to-background" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-primary/10 rounded-full blur-[120px]" />
          <div className="absolute top-20 left-1/4 w-[400px] h-[300px] bg-secondary/8 rounded-full blur-[100px]" />
          {/* Grid lines */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-24">
          <motion.div initial="hidden" animate="show" variants={stagger}>

            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-semibold text-primary uppercase tracking-widest">Habibi Host — Panel Reseller</span>
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl font-display font-extrabold text-white mb-6 leading-[1.1] tracking-tight">
              Server Game &amp; VPS<br />
              <span className="gradient-text text-glow">Performa Tinggi</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Dapatkan server game atau VPS kamu dalam hitungan menit. Infrastruktur premium, harga terjangkau, support aktif.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <a
                href="#packages"
                className="group inline-flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
              >
                Lihat Paket
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <Link
                href="/status"
                className="inline-flex items-center gap-2 px-8 py-4 glass-panel text-white font-semibold rounded-xl hover:bg-white/10 transition-all duration-300"
              >
                Cek Pesanan
              </Link>
            </motion.div>

            {/* Stats row */}
            <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {stats.map((s) => (
                <div key={s.label} className="glass-card rounded-2xl p-4 text-center">
                  <div className="text-2xl font-display font-bold text-white">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-medium">{s.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => (
            <motion.div key={f.title} variants={fadeUp} className="glass-card rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all group">
              <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center mb-4", f.bg)}>
                <f.icon className={cn("w-5 h-5", f.color)} />
              </div>
              <h3 className="text-white font-semibold mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Packages ── */}
      <section id="packages" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
          <motion.div variants={fadeUp} className="text-center mb-14">
            <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Harga Transparan</p>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-4">Pilih Paket yang Tepat</h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-base">
              Tanpa biaya tersembunyi. Server aktif setelah pesanan dikonfirmasi admin.
            </p>
          </motion.div>

          {isLoading ? (
            <LoadingSpinner size="lg" />
          ) : error ? (
            <div className="text-center p-8 glass-card rounded-2xl border-red-500/20">
              <p className="text-red-400">Gagal memuat paket. Silakan coba lagi nanti.</p>
            </div>
          ) : !packages?.length ? (
            <div className="text-center p-14 glass-card rounded-2xl">
              <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-40" />
              <h3 className="text-xl font-bold text-white mb-2">Belum Ada Paket</h3>
              <p className="text-muted-foreground">Admin belum menambahkan paket hosting.</p>
            </div>
          ) : (
            <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packages.map((pkg) => (
                <motion.div key={pkg.id} variants={fadeUp}>
                  <div className={cn(
                    "relative h-full flex flex-col rounded-2xl border transition-all duration-300 hover:-translate-y-1 group overflow-hidden",
                    pkg.isUnlimited
                      ? "bg-gradient-to-b from-primary/10 to-secondary/5 border-primary/40 shadow-lg shadow-primary/10"
                      : "glass-card border-white/8 hover:border-white/15 hover:shadow-lg hover:shadow-primary/5"
                  )}>

                    {pkg.isUnlimited && (
                      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent" />
                    )}

                    {pkg.isUnlimited && (
                      <div className="flex items-center gap-1.5 px-6 pt-5 pb-0">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Paling Laris</span>
                      </div>
                    )}

                    <div className="p-6 flex flex-col h-full">
                      {/* Package name & price */}
                      <div className="mb-6">
                        <h3 className="text-xl font-display font-bold text-white mb-1">{pkg.name}</h3>
                        {pkg.description && <p className="text-sm text-muted-foreground">{pkg.description}</p>}
                      </div>

                      <div className="flex items-baseline gap-1 mb-7">
                        <span className="text-3xl font-display font-bold text-white">{formatRupiah(pkg.pricePerMonth)}</span>
                        <span className="text-sm text-muted-foreground">/bulan</span>
                      </div>

                      {/* Specs */}
                      <div className="space-y-3 mb-7 flex-grow">
                        {[
                          { icon: Zap, label: "RAM", value: pkg.isUnlimited ? "Unlimited" : `${pkg.ramMb >= 1024 ? pkg.ramMb / 1024 + " GB" : pkg.ramMb + " MB"}`, color: "text-amber-400 bg-amber-400/10" },
                          { icon: Cpu, label: "CPU", value: `${pkg.cpuPercent}%`, color: "text-blue-400 bg-blue-400/10" },
                          { icon: HardDrive, label: "Disk", value: `${pkg.diskMb >= 1024 ? pkg.diskMb / 1024 + " GB" : pkg.diskMb + " MB"}`, color: "text-violet-400 bg-violet-400/10" },
                        ].map((spec) => (
                          <div key={spec.label} className="flex items-center gap-3 py-2 px-3 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                            <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0", spec.color.split(" ")[1])}>
                              <spec.icon className={cn("w-3.5 h-3.5", spec.color.split(" ")[0])} />
                            </div>
                            <span className="text-sm text-muted-foreground flex-1">{spec.label}</span>
                            <span className="text-sm font-semibold text-white">{spec.value}</span>
                          </div>
                        ))}

                        <div className="flex items-center gap-2 pt-1">
                          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          <span className="text-xs text-muted-foreground">Panel Pterodactyl Full Access</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          <span className="text-xs text-muted-foreground">Aktif otomatis setelah dikonfirmasi</span>
                        </div>
                      </div>

                      {/* CTA */}
                      <button
                        onClick={() => reseller ? setLocation(`/order/${pkg.id}`) : setLocation("/login")}
                        className={cn(
                          "w-full py-3.5 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 group/btn",
                          pkg.isUnlimited
                            ? "bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20"
                            : "bg-white/[0.06] hover:bg-white/[0.10] text-white border border-white/10 hover:border-white/20"
                        )}
                      >
                        {reseller ? "Pesan Sekarang" : "Login untuk Memesan"}
                        <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden p-10 md:p-14 text-center border border-primary/20"
          style={{ background: "linear-gradient(135deg, hsl(225 90% 62% / 0.15) 0%, hsl(262 70% 65% / 0.10) 100%)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[150px] bg-primary/15 rounded-full blur-[80px]" />
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Siap Mulai Sekarang?</h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">Login sebagai reseller dan mulai buat server untuk pelangganmu.</p>
            <Link
              href={reseller ? "/servers" : "/login"}
              className="inline-flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
            >
              {reseller ? "Server Saya" : "Login Reseller"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      </section>

    </PageTransition>
  );
}
