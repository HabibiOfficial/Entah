import { useState } from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { Lock, ArrowRight } from "lucide-react";

export function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "admin123") {
      sessionStorage.setItem("admin_auth", "true");
      onLogin();
    } else {
      setError(true);
      setTimeout(() => setError(false), 3000);
    }
  };

  return (
    <PageTransition className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
        
        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-6 mx-auto border border-white/10 shadow-lg">
          <Lock className="w-8 h-8 text-primary" />
        </div>
        
        <h1 className="text-2xl font-display font-bold text-white text-center mb-2">Area Admin</h1>
        <p className="text-muted-foreground text-center mb-8">Silakan masukkan password untuk melanjutkan.</p>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password..."
              className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-center text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-lg tracking-widest"
              autoFocus
            />
            {error && <p className="text-destructive text-sm text-center">Password salah!</p>}
          </div>
          
          <button
            type="submit"
            className="w-full py-4 bg-primary hover:bg-primary/90 text-background font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-primary/20"
          >
            Masuk <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
