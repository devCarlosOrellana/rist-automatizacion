'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useProducts, useDeleteProduct } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Product } from '@/types';

export default function ProductsPage() {
  const { data: products, isLoading } = useProducts();
  const deleteMutation = useDeleteProduct();
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const filtered = products?.filter(
    (p) => !search || p.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({ type: 'success', message: 'Producto eliminado' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Productos</h1>
          <p className="text-surface-500 text-sm mt-0.5">Catálogo de productos para WhatsApp</p>
        </div>
        <Link href="/products/new">
          <Button>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nuevo Producto
          </Button>
        </Link>
      </div>

      <div className="max-w-xs">
        <Input placeholder="Buscar producto..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5">
              <Skeleton className="h-5 w-32 mb-3" />
              <Skeleton className="h-4 w-48 mb-4" />
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-surface-400">
            {search ? 'No se encontraron productos' : 'No hay productos aún. ¡Crea el primero!'}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-surface-200 bg-surface-0 p-5 hover:shadow-md hover:border-surface-300 transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-surface-900 group-hover:text-brand-600 transition-colors">
                    {p.name}
                  </h3>
                  <p className="text-xs text-surface-400 mt-0.5">{p.slug}</p>
                </div>
                <Badge variant={p.active ? 'success' : 'muted'} dot>
                  {p.active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>

              {p.description && (
                <p className="text-sm text-surface-500 mb-3 line-clamp-2">{p.description}</p>
              )}

              {p.models && p.models.length > 0 && (
                <div className="mb-4 space-y-1.5">
                  {p.models.slice(0, 3).map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-sm">
                      <span className="text-surface-600 truncate mr-2">{m.name}</span>
                      <span className="font-semibold text-surface-900 whitespace-nowrap">{formatCurrency(m.price)}</span>
                    </div>
                  ))}
                  {p.models.length > 3 && (
                    <p className="text-xs text-surface-400">+{p.models.length - 3} modelos más</p>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-surface-100">
                <Link href={`/products/${p.id}`} className="flex-1">
                  <Button variant="ghost" size="sm" className="w-full">Editar</Button>
                </Link>
                <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)} aria-label="Eliminar">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 text-red-500">
                    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Producto</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Eliminar <strong>{deleteTarget?.name}</strong>? Esta acción no se puede deshacer.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
