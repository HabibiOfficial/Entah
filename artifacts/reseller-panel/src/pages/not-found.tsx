import { Link } from "wouter";
import { AlertCircle } from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";

export default function NotFound() {
  return (
    <PageTransition className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="text-center glass-panel p-12 rounded-3xl max-w-md w-full border border-white/10">
        <AlertCircle className="w-16 h-16 text-primary mx-auto mb-6" />
        <h1 className="text-4xl font-display font-bold text-white mb-4">404</h1>
        <p className="text-muted-foreground mb-8">
          Halaman yang Anda cari tidak ditemukan atau telah dipindahkan.
        </p>
        <Link href="/" className="inline-flex px-8 py-3 rounded-xl bg-primary text-background font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
          Kembali ke Beranda
        </Link>
      </div>
    </PageTransition>
  );
}
