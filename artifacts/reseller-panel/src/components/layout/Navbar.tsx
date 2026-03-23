import { Link, useLocation } from "wouter";
import { Server, LayoutDashboard, Search, Menu, X, LogOut, User, HardDriveDownload } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

export function Navbar() {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { reseller, logout } = useAuth();

  const baseLinks = [
    { href: "/", label: "Beranda", icon: Server },
    { href: "/status", label: "Cek Pesanan", icon: Search },
    { href: "/admin", label: "Admin Panel", icon: LayoutDashboard },
  ];

  const resellerLinks = [
    { href: "/", label: "Beranda", icon: Server },
    { href: "/servers", label: "Server Saya", icon: HardDriveDownload },
    { href: "/status", label: "Cek Pesanan", icon: Search },
  ];

  const navLinks = reseller ? resellerLinks : baseLinks;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06]" style={{ background: "hsl(222 47% 5% / 0.85)", backdropFilter: "blur(20px)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[68px]">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-md shadow-primary/30">
              <Server className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-white">
              Habibi<span className="text-primary">Host</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive
                      ? "text-white bg-white/10"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <link.icon className={cn("w-3.5 h-3.5", isActive && "text-primary")} />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Auth */}
          <div className="hidden md:flex items-center gap-2">
            {reseller ? (
              <>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                  <User className="w-3.5 h-3.5 text-primary" />
                  <span className="text-sm font-medium text-white">{reseller.name}</span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-white transition-all shadow-md shadow-primary/20"
              >
                <User className="w-3.5 h-3.5" />
                Login Reseller
              </Link>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/[0.06] p-4 flex flex-col gap-1" style={{ background: "hsl(222 47% 5% / 0.97)" }}>
          {navLinks.map((link) => {
            const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? "bg-primary/10 text-white border border-primary/20"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                )}
              >
                <link.icon className={cn("w-4 h-4", isActive && "text-primary")} />
                {link.label}
              </Link>
            );
          })}

          <div className="h-px bg-white/[0.06] my-2" />

          {reseller ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10">
                <User className="w-4 h-4 text-primary" />
                <span className="text-white text-sm font-medium">{reseller.name}</span>
              </div>
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-400/10 border border-transparent transition-all text-left"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold bg-primary text-white shadow-md shadow-primary/20"
            >
              <User className="w-4 h-4" />
              Login Reseller
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
