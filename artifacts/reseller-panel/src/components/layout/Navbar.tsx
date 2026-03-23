import { Link, useLocation } from "wouter";
import { Server, LayoutDashboard, Search, Menu, X, LogOut, User, HardDriveDownload } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
    { href: "/admin", label: "Admin Panel", icon: LayoutDashboard },
  ];

  const navLinks = reseller ? resellerLinks : baseLinks;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-x-0 border-t-0 border-b-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-white/10 group-hover:border-primary/50 transition-colors">
              <img
                src={`${import.meta.env.BASE_URL}images/logo.png`}
                alt="Logo"
                className="w-6 h-6 object-contain"
              />
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <span className="font-display font-bold text-xl tracking-wide text-white group-hover:text-primary transition-colors">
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
                    "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-white/10 text-white shadow-inner shadow-white/5"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  )}
                >
                  <link.icon className={cn("w-4 h-4", isActive ? "text-primary" : "")} />
                  {link.label}
                </Link>
              );
            })}

            {/* Auth section */}
            {reseller ? (
              <div className="flex items-center gap-2 ml-2 pl-2 border-l border-white/10">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-white">{reseller.name}</span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-all"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="ml-2 flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 transition-all"
              >
                <User className="w-4 h-4" />
                Login Reseller
              </Link>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-muted-foreground hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel absolute top-20 left-0 right-0 border-t border-white/10 p-4 flex flex-col gap-2 shadow-2xl">
          {navLinks.map((link) => {
            const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground hover:text-white hover:bg-white/5 border border-transparent"
                )}
              >
                <link.icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}

          {/* Mobile Auth */}
          {reseller ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20">
                <User className="w-5 h-5 text-primary" />
                <span className="text-white font-medium">{reseller.name}</span>
              </div>
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-red-400 hover:bg-red-400/10 border border-transparent transition-all text-left"
              >
                <LogOut className="w-5 h-5" />
                Keluar
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium bg-primary/10 text-primary border border-primary/20"
            >
              <User className="w-5 h-5" />
              Login Reseller
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
