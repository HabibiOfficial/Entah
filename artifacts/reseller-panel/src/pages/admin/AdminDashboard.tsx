import { useState } from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { LogOut, LayoutDashboard, ShoppingBag, Package as PkgIcon, Users, User } from "lucide-react";
import { StatsTab } from "./components/StatsTab";
import { OrdersTab } from "./components/OrdersTab";
import { PackagesTab } from "./components/PackagesTab";
import { ResellersTab } from "./components/ResellersTab";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

interface AdminInfo { id: number; username: string; name: string }

export function AdminDashboard({
  token,
  adminInfo,
  onLogout,
}: {
  token: string;
  adminInfo: AdminInfo;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"stats" | "orders" | "packages" | "resellers">("stats");
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    onLogout();
    setLocation("/");
  };

  const tabs = [
    { id: "stats",     label: "Dashboard", icon: LayoutDashboard },
    { id: "orders",    label: "Pesanan",   icon: ShoppingBag },
    { id: "packages",  label: "Paket",     icon: PkgIcon },
    { id: "resellers", label: "Reseller",  icon: Users },
  ] as const;

  return (
    <PageTransition className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Admin Panel</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="w-4 h-4 text-primary" />
            <span className="text-white font-medium">{adminInfo.name}</span>
            <span className="text-zinc-600">(@{adminInfo.username})</span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all"
        >
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      </div>

      <div className="flex space-x-1 bg-black/40 p-1 rounded-2xl border border-white/5 mb-8 w-full md:w-auto md:inline-flex overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition-all text-sm whitespace-nowrap",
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
        {activeTab === "stats"     && <StatsTab token={token} />}
        {activeTab === "orders"    && <OrdersTab token={token} />}
        {activeTab === "packages"  && <PackagesTab token={token} />}
        {activeTab === "resellers" && <ResellersTab token={token} adminId={adminInfo.id} />}
      </div>
    </PageTransition>
  );
}
