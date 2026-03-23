import { useState, useEffect } from "react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ShoppingCart, Server, CheckCircle, Clock, XCircle, Package as PkgIcon, Users, UserCheck, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface StatsTabProps { token: string }

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  approvedOrders: number;
  rejectedOrders: number;
  totalPackages: number;
  activePackages: number;
  totalResellers: number;
  activeResellers: number;
}

export function StatsTab({ token }: StatsTabProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setStats(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (isLoading) return <LoadingSpinner size="lg" className="py-20" />;
  if (!stats) return null;

  const statCards = [
    { label: "Total Pesanan",     value: stats.totalOrders,     icon: ShoppingCart, color: "text-blue-400",    bg: "bg-blue-400/10",    border: "border-blue-400/20" },
    { label: "Server Aktif",      value: stats.approvedOrders,  icon: CheckCircle,  color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
    { label: "Pesanan Pending",   value: stats.pendingOrders,   icon: Clock,        color: "text-yellow-400",  bg: "bg-yellow-400/10",  border: "border-yellow-400/20" },
    { label: "Pesanan Ditolak",   value: stats.rejectedOrders,  icon: XCircle,      color: "text-red-400",     bg: "bg-red-400/10",     border: "border-red-400/20" },
    { label: "Paket Aktif",       value: stats.activePackages,  icon: PkgIcon,      color: "text-purple-400",  bg: "bg-purple-400/10",  border: "border-purple-400/20" },
    { label: "Total Paket",       value: stats.totalPackages,   icon: Server,       color: "text-primary",     bg: "bg-primary/10",     border: "border-primary/20" },
    { label: "Reseller Aktif",    value: stats.activeResellers, icon: UserCheck,    color: "text-secondary",   bg: "bg-secondary/10",   border: "border-secondary/20" },
    { label: "Total Reseller",    value: stats.totalResellers,  icon: Users,        color: "text-orange-400",  bg: "bg-orange-400/10",  border: "border-orange-400/20" },
  ];

  return (
    <div className="space-y-6">
      {/* Refresh button */}
      <div className="flex justify-end">
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-muted-foreground hover:text-white hover:bg-white/10 transition-all"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className={cn("glass-panel p-5 rounded-2xl border flex items-center gap-4 transition-all hover:scale-[1.02]", stat.border)}>
            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", stat.bg, stat.color)}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground font-medium leading-tight mb-0.5">{stat.label}</p>
              <h3 className="text-2xl font-display font-bold text-white">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
