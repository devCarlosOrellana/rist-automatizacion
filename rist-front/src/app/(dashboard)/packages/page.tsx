'use client';

import { useState } from 'react';
import { usePackages, useCreatePackage, useUpdatePackage, useDeletePackage } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import type { MediaPackage } from '@/types';

export default function PackagesPage() {
  const { data: packages, isLoading } = usePackages();
  const createMutation = useCreatePackage();
  const updateMutation = useUpdatePackage();
  const deleteMutation = useDeletePackage();

  const [editItem, setEditItem] = useState<Partial<MediaPackage> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaPackage | null>(null);
  const isNew = editItem && !editItem.id;

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        await createMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Paquete creado' });
      } else {
        await updateMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Paquete actualizado' });
      }
      setEditItem(null);
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({ type: 'success', message: 'Paquete eliminado' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Paquetes Media</h1>
          <p className="text-surface-500 text-sm mt-0.5">Archivos multimedia por producto</p>
        </div>
        <Button onClick={() => setEditItem({ name: '', type: 'product', productId: '', active: true })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Nuevo Paquete
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5 h-32 animate-pulse" />
          ))}
        </div>
      ) : !packages?.length ? (
        <Card><CardContent className="py-16 text-center text-surface-400">No hay paquetes media</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((p) => (
            <div key={p.id} className="rounded-xl border border-surface-200 bg-surface-0 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-surface-900">{p.name}</h3>
                <Badge variant={p.active ? 'success' : 'muted'} dot className="text-2xs">
                  {p.active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
              {p.type && <p className="text-xs text-surface-400 mb-1">Tipo: {p.type}</p>}
              {p.productId && <p className="text-xs text-surface-400 mb-2">Producto ID: {p.productId}</p>}
              <p className="text-xs text-surface-400">
                {p.files?.length ?? 0} archivo(s)
              </p>
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-surface-100">
                <Button variant="ghost" size="sm" onClick={() => setEditItem(p)}>Editar</Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} className="text-red-500">Eliminar</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!editItem} onClose={() => setEditItem(null)}>
        <DialogHeader onClose={() => setEditItem(null)}>
          <DialogTitle>{isNew ? 'Nuevo Paquete' : 'Editar Paquete'}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <Input label="Nombre *" value={editItem?.name ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, name: e.target.value } : p)} />
            <Input label="Tipo" placeholder="product, audio, greeting, levanta, offer" value={editItem?.type ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, type: e.target.value } : p)} />
            <Input label="Producto ID" value={editItem?.productId ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, productId: e.target.value } : p)} />
            <Switch checked={editItem?.active ?? true} onChange={(v) => setEditItem((p) => p ? { ...p, active: v } : p)} label="Paquete activo" />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setEditItem(null)}>Cancelar</Button>
          <Button onClick={handleSave} loading={createMutation.isPending || updateMutation.isPending}>{isNew ? 'Crear' : 'Guardar'}</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}><DialogTitle>Eliminar Paquete</DialogTitle></DialogHeader>
        <DialogContent><p className="text-sm text-surface-600">¿Eliminar <strong>{deleteTarget?.name}</strong>?</p></DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
