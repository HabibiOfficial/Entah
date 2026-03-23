import { useState } from "react";
import { useAdminListPackages, useAdminDeletePackage, useAdminCreatePackage, useAdminUpdatePackage, getAdminListPackagesQueryKey, getListPackagesQueryKey } from "@workspace/api-client-react";
import type { CreatePackageBody, Package } from "@workspace/api-client-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Plus, Edit, Trash2, Loader2, X } from "lucide-react";
import { formatRupiah, cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const pkgSchema = z.object({
  name: z.string().min(1, "Nama wajib"),
  description: z.string().optional().nullable(),
  ramMb: z.coerce.number().min(0),
  diskMb: z.coerce.number().min(0),
  cpuPercent: z.coerce.number().min(0),
  pricePerMonth: z.coerce.number().min(0),
  isUnlimited: z.boolean(),
  isActive: z.boolean(),
  eggId: z.coerce.number().optional().nullable(),
  nodeId: z.coerce.number().optional().nullable(),
});

type PkgFormValues = z.infer<typeof pkgSchema>;

export function PackagesTab() {
  const { data: packages, isLoading } = useAdminListPackages();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<Package | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getAdminListPackagesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListPackagesQueryKey() });
  };

  const { mutate: createPkg, isPending: isCreating } = useAdminCreatePackage({
    mutation: {
      onSuccess: () => {
        toast({ title: "Berhasil", description: "Paket berhasil dibuat" });
        setIsModalOpen(false);
        invalidate();
      }
    }
  });

  const { mutate: updatePkg, isPending: isUpdating } = useAdminUpdatePackage({
    mutation: {
      onSuccess: () => {
        toast({ title: "Berhasil", description: "Paket berhasil diupdate" });
        setIsModalOpen(false);
        invalidate();
      }
    }
  });

  const { mutate: deletePkg, isPending: isDeleting } = useAdminDeletePackage({
    mutation: {
      onSuccess: () => {
        toast({ title: "Berhasil", description: "Paket dihapus" });
        invalidate();
      }
    }
  });

  const form = useForm<PkgFormValues>({
    resolver: zodResolver(pkgSchema),
    defaultValues: {
      name: "", description: "", ramMb: 1024, diskMb: 10240, cpuPercent: 100, pricePerMonth: 50000, isUnlimited: false, isActive: true, eggId: null, nodeId: null
    }
  });

  const openModal = (pkg?: Package) => {
    if (pkg) {
      setEditingPkg(pkg);
      form.reset({
        name: pkg.name, description: pkg.description, ramMb: pkg.ramMb, diskMb: pkg.diskMb, cpuPercent: pkg.cpuPercent, pricePerMonth: pkg.pricePerMonth, isUnlimited: pkg.isUnlimited, isActive: pkg.isActive, eggId: pkg.eggId, nodeId: pkg.nodeId
      });
    } else {
      setEditingPkg(null);
      form.reset({
        name: "", description: "", ramMb: 1024, diskMb: 10240, cpuPercent: 100, pricePerMonth: 50000, isUnlimited: false, isActive: true, eggId: null, nodeId: null
      });
    }
    setIsModalOpen(true);
  };

  const onSubmit = (data: PkgFormValues) => {
    if (editingPkg) {
      updatePkg({ id: editingPkg.id, data });
    } else {
      createPkg({ data: data as CreatePackageBody });
    }
  };

  if (isLoading) return <LoadingSpinner size="lg" className="py-20" />;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white">Kelola Paket</h3>
        <button 
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-primary text-background font-bold px-4 py-2 rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" /> Tambah Paket
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages?.map((pkg) => (
          <div key={pkg.id} className={cn(
            "glass-panel p-6 rounded-2xl border transition-all",
            pkg.isActive ? "border-white/10" : "border-red-500/20 opacity-70"
          )}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="text-lg font-bold text-white">{pkg.name}</h4>
                <div className="text-primary font-bold">{formatRupiah(pkg.pricePerMonth)}</div>
              </div>
              <span className={cn("px-2 py-1 text-xs rounded-md font-bold", pkg.isActive ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400")}>
                {pkg.isActive ? "Aktif" : "Nonaktif"}
              </span>
            </div>
            
            <div className="space-y-1 text-sm text-zinc-400 mb-6">
              <div>RAM: <span className="text-white">{pkg.isUnlimited ? "Unlimited" : `${pkg.ramMb} MB`}</span></div>
              <div>Disk: <span className="text-white">{pkg.diskMb} MB</span></div>
              <div>CPU: <span className="text-white">{pkg.cpuPercent}%</span></div>
            </div>
            
            <div className="flex gap-2 border-t border-white/10 pt-4">
              <button 
                onClick={() => openModal(pkg)}
                className="flex-1 flex justify-center items-center gap-2 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors"
              >
                <Edit className="w-4 h-4" /> Edit
              </button>
              <button 
                onClick={() => { if(confirm("Yakin hapus?")) deletePkg({ id: pkg.id }) }}
                disabled={isDeleting}
                className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-3xl relative border border-white/20">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white bg-white/5 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingPkg ? "Edit Paket" : "Tambah Paket Baru"}
            </h2>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Nama Paket</label>
                  <input {...form.register("name")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Harga per Bulan (Rp)</label>
                  <input type="number" {...form.register("pricePerMonth")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">RAM (MB)</label>
                  <input type="number" {...form.register("ramMb")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Disk (MB)</label>
                  <input type="number" {...form.register("diskMb")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">CPU (%)</label>
                  <input type="number" {...form.register("cpuPercent")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Pterodactyl Node ID (Opsional)</label>
                  <input type="number" {...form.register("nodeId")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Pterodactyl Egg ID (Opsional)</label>
                  <input type="number" {...form.register("eggId")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">Deskripsi (Opsional)</label>
                <textarea {...form.register("description")} className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white" rows={2} />
              </div>
              
              <div className="flex gap-6 p-4 bg-white/5 rounded-xl border border-white/10">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                  <input type="checkbox" {...form.register("isUnlimited")} className="w-4 h-4 accent-primary" />
                  Unlimited RAM (Label)
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                  <input type="checkbox" {...form.register("isActive")} className="w-4 h-4 accent-primary" />
                  Paket Aktif (Tampil di Publik)
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg bg-white/10 text-white font-medium hover:bg-white/20">Batal</button>
                <button type="submit" disabled={isCreating || isUpdating} className="px-6 py-2 rounded-lg bg-primary text-background font-bold hover:bg-primary/90 flex items-center gap-2">
                  {(isCreating || isUpdating) && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
