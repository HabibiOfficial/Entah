import { useState } from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LogOut, LayoutDashboard, ShoppingBag, Package as PkgIcon, Users } from "lucide-react";
import { StatsTab } from "./components/StatsTab";
import { OrdersTab } from "./components/OrdersTab";
import { PackagesTab } from "./components/PackagesTab";
import { ResellersTab } from "./components/ResellersTab";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<"stats" | "orders" | "packages" | "resellers">("stats");
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    sessionStorage.removeItem("admin_auth");
    onLogout();
    setLocation("/");
  };

  const tabs = [
    { id: "stats", label: "Dashboard", icon: LayoutDashboard },
    { id: "orders", label: "Pesanan", icon: ShoppingBag },
    { id: "packages", label: "Paket", icon: PkgIcon },
    { id: "resellers", label: "Reseller", icon: Users },
  ] as const;

  return (
    <PageTransition className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Admin Panel</h1>
          <p className="text-muted-foreground">Kelola pesanan dan paket hosting Pterodactyl Anda.</p>
        </div>
        
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all"
        >
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      </div>

      <div className="flex space-x-1 bg-black/40 p-1 rounded-2xl border border-white/5 mb-8 w-full md:w-auto md:inline-flex">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all text-sm",
              activeTab === tab.id 
                ? "bg-white/10 text-white shadow-lg border border-white/10" 
                : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="min-h-[50vh]">
        {activeTab === "stats" && <StatsTab />}
        {activeTab === "orders" && <OrdersTab />}
        {activeTab === "packages" && <PackagesTab />}
        {activeTab === "resellers" && <ResellersTab />}
      </div>
    </PageTransition>
  );
}
