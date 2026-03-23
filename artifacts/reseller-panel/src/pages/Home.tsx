import { useListPackages, type Package as PkgType } from "@workspace/api-client-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PaymentInfo } from "@/components/ui/PaymentInfo";
import { formatRupiah, cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import {
  Server, Cpu, HardDrive, Zap, Shield, Clock, Headphones,
  CheckCircle, ArrowRight, Star, MessageCircle, ChevronDown,
  ChevronUp, Package, CreditCard, Play, Info, ShoppingBag
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface DigitalProduct { id: number; name: string; description?: string | null; category: string; price: number; iconEmoji?: string | null; badge?: string | null; features: string[] }

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };
const stagger = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };

const features = [
  { icon: Zap, title: "Instan Aktif", desc: "Server aktif setelah pembayaran dikonfirmasi admin.", color: "text-amber-400", bg: "bg-amber-400/10" },
  { icon: Shield, title: "99.9% Uptime", desc: "Infrastruktur handal dengan jaminan uptime tinggi.", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { icon: Clock, title: "Panel 24/7", desc: "Akses panel kontrol kapan saja, dari mana saja.", color: "text-blue-400", bg: "bg-blue-400/10" },
  { icon: Headphones, title: "Support Aktif", desc: "Tim siap membantu melalui WhatsApp langsung.", color: "text-violet-400", bg: "bg-violet-400/10" },
];

const stats = [
  { value: "99.9%", label: "Uptime" },
  { value: "< 1ms", label: "Latency" },
  { value: "24/7", label: "Support" },
  { value: "100%", label: "Kontrol Penuh" },
];

const steps = [
  { num: "01", icon: Package, title: "Pilih Paket", desc: "Lihat daftar paket di bawah dan pilih sesuai kebutuhan server kamu.", color: "text-blue-400 bg-blue-400/10 border-blue-400/20" },
  { num: "02", icon: Info, title: "Isi Data", desc: "Lengkapi nama, email, dan nama server yang kamu inginkan.", color: "text-violet-400 bg-violet-400/10 border-violet-400/20" },
  { num: "03", icon: CreditCard, title: "Lakukan Pembayaran", desc: "Transfer sesuai metode pembayaran yang tersedia (QRIS, Dana, dll).", color: "text-amber-400 bg-amber-400/10 border-amber-400/20" },
  { num: "04", icon: Play, title: "Server Aktif!", desc: "Admin akan verifikasi dan server kamu langsung bisa digunakan.", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
];

const faqs = [
  { q: "Berapa lama server aktif setelah saya bayar?", a: "Server biasanya diaktifkan dalam waktu 5-30 menit setelah pembayaran terverifikasi oleh admin. Kami berusaha secepatnya." },
  { q: "Pembayaran apa saja yang diterima?", a: "Kami menerima berbagai metode pembayaran seperti QRIS, Dana, GoPay, OVO, transfer bank, dan lainnya. Lihat daftar lengkap di bagian 'Metode Pembayaran' di bawah." },
  { q: "Apakah bisa ganti paket setelah aktif?", a: "Untuk upgrade atau downgrade paket, silakan hubungi admin melalui WhatsApp kami." },
  { q: "Bagaimana cara cek status pesanan saya?", a: "Setelah memesan, kamu akan mendapat ID pesanan. Gunakan menu 'Cek Pesanan' di navbar atau kunjungi /status untuk melacak status server kamu." },
  { q: "Apakah data/server saya aman?", a: "Server berjalan di infrastruktur Pterodactyl yang terisolasi. Hanya kamu yang bisa mengakses server milikmu dengan email dan password unik." },
  { q: "Apa itu Pterodactyl?", a: "Pterodactyl adalah panel manajemen game server open-source yang populer. Kamu bisa mengakses, mulai, hentikan, dan kelola server langsung dari browser." },
];

const DEFAULT_WA = "628131919213";

export function Home() {
  const { data: packages, isLoading, error } = useListPackages();
  const [, setLocation] = useLocation();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [products, setProducts] = useState<DigitalProduct[]>([]);
  const [waNumber, setWaNumber] = useState(DEFAULT_WA);

  useEffect(() => {
    fetch(`${API_BASE}/products`)
      .then((r) => r.ok ? r.json() : [])
      .then(setProducts)
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/site-settings`)
      .then((r) => r.ok ? r.json() : {})
      .then((s: Record<string, string>) => { if (s.whatsapp_number) setWaNumber(s.whatsapp_number); })
      .catch(() => {});
  }, []);

  return (
    <PageTransition className="pt-20 pb-24">

      {/* ── Hero ── */}
      <section className="relative min-h-[88vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.08] via-background to-background" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-primary/10 rounded-full blur-[120px]" />
          <div className="absolute top-20 left-1/4 w-[400px] h-[300px] bg-secondary/8 rounded-full blur-[100px]" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-24">
          <motion.div initial="hidden" animate="show" variants={stagger}>
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-semibold text-primary uppercase tracking-widest">HabibiHost — Server Game & Hosting</span>
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl font-display font-extrabold text-white mb-6 leading-[1.1] tracking-tight">
              Server Game &amp; VPS<br />
              <span className="gradient-text text-glow">Performa Tinggi</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Dapatkan server game atau VPS kamu dalam hitungan menit. Infrastruktur premium, harga terjangkau, support aktif 24/7.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <a href="#packages"
                className="group inline-flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5">
                Lihat Paket Sekarang
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <Link href="/status"
                className="inline-flex items-center gap-2 px-8 py-4 glass-panel text-white font-semibold rounded-xl hover:bg-white/10 transition-all duration-300">
                Cek Status Pesanan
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
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
              Tanpa biaya tersembunyi. Server aktif setelah pembayaran dikonfirmasi. Bisa pesan langsung tanpa daftar.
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
              {packages.map((pkg: PkgType) => (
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
                      <div className="mb-6">
                        <h3 className="text-xl font-display font-bold text-white mb-1">{pkg.name}</h3>
                        {pkg.description && <p className="text-sm text-muted-foreground">{pkg.description}</p>}
                      </div>

                      <div className="flex items-baseline gap-1 mb-7">
                        <span className="text-3xl font-display font-bold text-white">{formatRupiah(pkg.pricePerMonth)}</span>
                        <span className="text-sm text-muted-foreground">/bulan</span>
                      </div>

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
                          <span className="text-xs text-muted-foreground">Aktif setelah pembayaran dikonfirmasi</span>
                        </div>
                      </div>

                      <button
                        onClick={() => setLocation(`/order/${pkg.id}`)}
                        className={cn(
                          "w-full py-3.5 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 group/btn",
                          pkg.isUnlimited
                            ? "bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20"
                            : "bg-white/[0.06] hover:bg-white/[0.10] text-white border border-white/10 hover:border-white/20"
                        )}
                      >
                        Pesan Sekarang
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

      {/* ── Produk Digital ── */}
      {products.length > 0 && (
        <section id="produk-digital" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp} className="text-center mb-12">
              <p className="text-xs font-bold text-violet-400 uppercase tracking-widest mb-3">Produk Digital</p>
              <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-4">Produk &amp; Script Unggulan</h2>
              <p className="text-muted-foreground max-w-xl mx-auto text-base">Bot WhatsApp, script, tools, dan produk digital lainnya siap pakai.</p>
            </motion.div>

            <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((prod) => (
                <motion.div key={prod.id} variants={fadeUp}>
                  <div className="relative h-full flex flex-col rounded-2xl border glass-card border-white/8 hover:border-violet-400/30 hover:shadow-lg hover:shadow-violet-500/5 transition-all duration-300 hover:-translate-y-1 overflow-hidden p-6">
                    {prod.badge && (
                      <div className="absolute top-4 right-4 text-xs px-2.5 py-1 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20 font-bold uppercase tracking-wide">
                        {prod.badge}
                      </div>
                    )}
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-14 h-14 rounded-2xl bg-violet-400/10 border border-violet-400/20 flex items-center justify-center text-2xl shrink-0">
                        {prod.iconEmoji || "📦"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-display font-bold text-white leading-tight">{prod.name}</h3>
                        {prod.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{prod.description}</p>}
                      </div>
                    </div>

                    {prod.features && prod.features.length > 0 && (
                      <div className="space-y-2 mb-5 flex-grow">
                        {prod.features.map((feat, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <CheckCircle className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                            <span className="text-xs text-muted-foreground">{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-2xl font-display font-bold text-white">{formatRupiah(prod.price)}</p>
                        <p className="text-xs text-muted-foreground">sekali bayar</p>
                      </div>
                      <a
                        href={`https://wa.me/${waNumber}?text=Halo%2C%20saya%20ingin%20membeli%20produk%20${encodeURIComponent(prod.name)}%20seharga%20${formatRupiah(prod.price)}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 hover:border-violet-500/40 text-violet-300 hover:text-violet-200 rounded-xl text-sm font-semibold transition-all"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Pesan via WA
                      </a>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </section>
      )}

      {/* ── Cara Pesan ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
          <motion.div variants={fadeUp} className="text-center mb-14">
            <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Mudah & Cepat</p>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-4">Cara Pesan Server</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">4 langkah simpel untuk punya server game/VPS sendiri.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, i) => (
              <motion.div key={step.num} variants={fadeUp} className="relative">
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-[1px] bg-gradient-to-r from-white/10 to-transparent z-0" style={{ width: "calc(100% - 2rem)", transform: "translateX(1rem)" }} />
                )}
                <div className="glass-card rounded-2xl p-6 border border-white/8 hover:border-white/14 transition-all relative z-10">
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 border", step.color)}>
                    <step.icon className={cn("w-5 h-5", step.color.split(" ")[0])} />
                  </div>
                  <div className="text-xs font-bold text-zinc-600 mb-1 font-mono">{step.num}</div>
                  <h3 className="font-bold text-white mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Metode Pembayaran ── */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
          <motion.div variants={fadeUp} className="text-center mb-10">
            <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Fleksibel</p>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Metode Pembayaran</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">Transfer ke salah satu metode di bawah, lalu konfirmasi ke admin.</p>
          </motion.div>

          <motion.div variants={fadeUp} className="glass-panel rounded-3xl p-6 md:p-8 border border-white/8">
            <PaymentMethodsPreview />
          </motion.div>
        </motion.div>
      </section>

      {/* ── FAQ ── */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
          <motion.div variants={fadeUp} className="text-center mb-12">
            <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Ada Pertanyaan?</p>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">FAQ</h2>
            <p className="text-muted-foreground">Pertanyaan yang sering ditanyakan.</p>
          </motion.div>

          <motion.div variants={fadeUp} className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="glass-card rounded-2xl border border-white/8 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <span className="font-semibold text-white pr-4">{faq.q}</span>
                  {openFaq === i
                    ? <ChevronUp className="w-4 h-4 text-primary shrink-0" />
                    : <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />}
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-white/5 pt-3">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── CTA / Contact ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden p-10 md:p-16 text-center border border-primary/20"
          style={{ background: "linear-gradient(135deg, hsl(225 90% 62% / 0.15) 0%, hsl(262 70% 65% / 0.10) 100%)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[150px] bg-primary/15 rounded-full blur-[80px]" />
          <div className="relative z-10">
            <div className="w-14 h-14 mx-auto mb-6 rounded-2xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center">
              <MessageCircle className="w-7 h-7 text-emerald-400" />
            </div>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Butuh Bantuan?</h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Hubungi kami langsung via WhatsApp. Admin siap membantu 24/7 untuk pertanyaan, konfirmasi pembayaran, dan support teknis.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-500 hover:bg-emerald-500/90 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5"
              >
                <MessageCircle className="w-5 h-5" />
                Chat WhatsApp Admin
              </a>
              <a href="#packages"
                className="inline-flex items-center gap-2 px-8 py-4 glass-panel text-white font-semibold rounded-xl hover:bg-white/10 transition-all">
                Lihat Paket <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </motion.div>
      </section>

    </PageTransition>
  );
}

// ── Payment Methods Preview (fetched from API) ────────────────────────────────
function PaymentMethodsPreview() {
  const [methods, setMethods] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

  useEffect(() => {
    fetch(`${API_BASE}/payment-settings`)
      .then((r) => r.json())
      .then((data) => { setMethods(data); setIsLoading(false); })
      .catch(() => setIsLoading(false));
  }, []);

  if (isLoading) return <div className="flex justify-center py-6"><div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;

  if (!methods.length) {
    return (
      <div className="text-center py-8 space-y-2">
        <p className="text-zinc-400">Metode pembayaran akan ditampilkan di sini setelah dikonfigurasi oleh admin.</p>
        <p className="text-xs text-zinc-500">Saat ini silakan hubungi admin via WhatsApp untuk info pembayaran.</p>
      </div>
    );
  }

  return <PaymentInfo />;
}
