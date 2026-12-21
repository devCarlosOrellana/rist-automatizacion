'use client';

import { useState } from 'react';
import { usePromotions, useCreatePromotion, useUpdatePromotion, useDeletePromotion } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Promotion } from '@/types';

export default function PromotionsPage() {
  const { data: promotions, isLoading } = usePromotions();
  const createMutation = useCreatePromotion();
  const updateMutation = useUpdatePromotion();
  const deleteMutation = useDeletePromotion();

  const [editItem, setEditItem] = useState<Partial<Promotion> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const isNew = editItem && !editItem.id;

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        await createMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Promoción creada' });
      } else {
        await updateMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Promoción actualizada' });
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
      toast({ type: 'success', message: 'Promoción eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Promociones</h1>
          <p className="text-surface-500 text-sm mt-0.5">Campañas y ofertas por WhatsApp</p>
        </div>
        <Button onClick={() => setEditItem({ name: '', content: '', active: true, startsAt: '', endsAt: '' })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Nueva Promoción
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5 h-36 animate-pulse" />
          ))}
        </div>
      ) : !promotions?.length ? (
        <Card><CardContent className="py-16 text-center text-surface-400">No hay promociones</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promotions.map((p) => {
            const isActive = p.active && new Date(p.endsAt) > new Date();
            return (
              <div key={p.id} className="rounded-xl border border-surface-200 bg-surface-0 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-surface-900">{p.name}</h3>
                  <Badge variant={isActive ? 'success' : 'muted'} dot>
                    {isActive ? 'Activa' : 'Inactiva'}
                  </Badge>
                </div>
                <p className="text-sm text-surface-600 mb-3 line-clamp-2">{p.content}</p>
                <p className="text-xs text-surface-400">
                  {formatDate(p.startsAt)} — {formatDate(p.endsAt)}
                </p>
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-surface-100">
                  <Button variant="ghost" size="sm" onClick={() => setEditItem(p)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} className="text-red-500">Eliminar</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!editItem} onClose={() => setEditItem(null)}>
        <DialogHeader onClose={() => setEditItem(null)}>
          <DialogTitle>{isNew ? 'Nueva Promoción' : 'Editar Promoción'}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <Input label="Nombre *" value={editItem?.name ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, name: e.target.value } : p)} />
            <Textarea label="Contenido del mensaje" rows={4} value={editItem?.content ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, content: e.target.value } : p)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Inicio" type="date" value={editItem?.startsAt?.slice(0, 10) ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, startsAt: new Date(e.target.value).toISOString() } : p)} />
              <Input label="Fin" type="date" value={editItem?.endsAt?.slice(0, 10) ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, endsAt: new Date(e.target.value).toISOString() } : p)} />
            </div>
            <Switch checked={editItem?.active ?? true} onChange={(v) => setEditItem((p) => p ? { ...p, active: v } : p)} label="Promoción activa" />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setEditItem(null)}>Cancelar</Button>
          <Button onClick={handleSave} loading={createMutation.isPending || updateMutation.isPending}>{isNew ? 'Crear' : 'Guardar'}</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}><DialogTitle>Eliminar Promoción</DialogTitle></DialogHeader>
        <DialogContent><p className="text-sm text-surface-600">¿Eliminar <strong>{deleteTarget?.name}</strong>?</p></DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
