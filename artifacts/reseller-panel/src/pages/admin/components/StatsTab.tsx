import { useAdminGetStats } from "@workspace/api-client-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ShoppingCart, Server, CheckCircle, Clock, XCircle, Package as PkgIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatsTab() {
  const { data: stats, isLoading } = useAdminGetStats();

  if (isLoading) return <LoadingSpinner size="lg" className="py-20" />;
  if (!stats) return null;

  const statCards = [
    { label: "Total Pesanan", value: stats.totalOrders, icon: ShoppingCart, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
    { label: "Pesanan Pending", value: stats.pendingOrders, icon: Clock, color: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" },
    { label: "Pesanan Disetujui", value: stats.approvedOrders, icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
    { label: "Pesanan Ditolak", value: stats.rejectedOrders, icon: XCircle, color: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" },
    { label: "Total Paket", value: stats.totalPackages, icon: PkgIcon, color: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/20" },
    { label: "Paket Aktif", value: stats.activePackages, icon: Server, color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {statCards.map((stat, i) => (
        <div key={i} className={cn("glass-panel p-6 rounded-2xl border flex items-center gap-6 transition-all hover:scale-[1.02]", stat.border)}>
          <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center", stat.bg, stat.color)}>
            <stat.icon className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground font-medium mb-1">{stat.label}</p>
            <h3 className="text-3xl font-display font-bold text-white">{stat.value}</h3>
          </div>
        </div>
      ))}
    </div>
  );
}
