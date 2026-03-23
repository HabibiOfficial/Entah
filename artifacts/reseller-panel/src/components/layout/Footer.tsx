import { Server } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Server className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-sm font-semibold text-white/60">HabibiHost</span>
            <span className="text-sm text-muted-foreground hidden sm:inline">— Panel Reseller Pterodactyl</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span>&copy; {new Date().getFullYear()} HabibiHost. Hak cipta dilindungi.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
