import { useAdminListOrders, useAdminApproveOrder, useAdminRejectOrder } from "@workspace/api-client-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Check, X, Server, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { getAdminListOrdersQueryKey, getAdminGetStatsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function OrdersTab() {
  const { data: orders, isLoading } = useAdminListOrders();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: getAdminListOrdersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getAdminGetStatsQueryKey() });
  };

  const { mutate: approve, isPending: isApproving } = useAdminApproveOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: "Berhasil", description: "Pesanan disetujui & server dibuat." });
        onSuccess();
      },
      onError: (err) => toast({ title: "Gagal", description: err.error, variant: "destructive" })
    }
  });

  const { mutate: reject, isPending: isRejecting } = useAdminRejectOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: "Berhasil", description: "Pesanan ditolak." });
        onSuccess();
      },
      onError: (err) => toast({ title: "Gagal", description: "Terjadi kesalahan", variant: "destructive" })
    }
  });

  if (isLoading) return <LoadingSpinner size="lg" className="py-20" />;

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-white/5 uppercase text-zinc-400 font-medium">
            <tr>
              <th className="px-6 py-4">ID</th>
              <th className="px-6 py-4">Pelanggan</th>
              <th className="px-6 py-4">Server</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Tanggal</th>
              <th className="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {orders?.map((order) => (
              <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4 font-mono text-muted-foreground">#{order.id}</td>
                <td className="px-6 py-4">
                  <div className="font-bold text-white">{order.customerName}</div>
                  <div className="text-xs text-muted-foreground">{order.customerEmail}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-white">
                    <Server className="w-4 h-4 text-secondary" />
                    {order.serverName}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Paket: {order.package.name}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold border",
                    order.status === 'pending' ? "bg-yellow-400/10 text-yellow-400 border-yellow-400/20" :
                    order.status === 'approved' ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" :
                    "bg-red-400/10 text-red-400 border-red-400/20"
                  )}>
                    {order.status.toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 text-zinc-400">
                  {format(new Date(order.createdAt), "d MMM yyyy", { locale: id })}
                </td>
                <td className="px-6 py-4 text-right">
                  {order.status === 'pending' && (
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => approve({ id: order.id })}
                        disabled={isApproving || isRejecting}
                        className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                        title="Setujui & Buat Server"
                      >
                        {isApproving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => reject({ id: order.id })}
                        disabled={isApproving || isRejecting}
                        className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                        title="Tolak Pesanan"
                      >
                        {isRejecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {(!orders || orders.length === 0) && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  Belum ada pesanan masuk.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
