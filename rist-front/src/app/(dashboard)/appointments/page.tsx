'use client';

import { useState } from 'react';
import { useAppointments, useCreateAppointment, useUpdateAppointment, useDeleteAppointment } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Appointment } from '@/types';

const statusLabels: Record<string, string> = {
  scheduled: 'Programada',
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
};

const statusVariant: Record<string, 'info' | 'success' | 'muted' | 'danger'> = {
  scheduled: 'info',
  confirmed: 'success',
  completed: 'muted',
  cancelled: 'danger',
};

export default function AppointmentsPage() {
  const { data: appointments, isLoading } = useAppointments();
  const createMutation = useCreateAppointment();
  const updateMutation = useUpdateAppointment();
  const deleteMutation = useDeleteAppointment();

  const [editItem, setEditItem] = useState<Partial<Appointment> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const isNew = editItem && !editItem.id;

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        await createMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Cita creada' });
      } else {
        await updateMutation.mutateAsync(editItem as any);
        toast({ type: 'success', message: 'Cita actualizada' });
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
      toast({ type: 'success', message: 'Cita eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Citas</h1>
          <p className="text-surface-500 text-sm mt-0.5">Gestiona las citas con tus clientes</p>
        </div>
        <Button onClick={() => setEditItem({ contactName: '', date: '', status: 'scheduled', location: '', product: '', notes: '' })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Nueva Cita
        </Button>
      </div>

      <div className="rounded-xl border border-surface-200 bg-surface-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contacto</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="hidden sm:table-cell">Ubicación</TableHead>
              <TableHead className="hidden md:table-cell">Producto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton columns={6} rows={5} />
            ) : !appointments?.length ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-surface-400">
                  No hay citas programadas
                </TableCell>
              </TableRow>
            ) : (
              appointments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.contactName}</TableCell>
                  <TableCell className="text-surface-600 text-sm">{formatDateTime(a.date)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-surface-500">{a.location || '—'}</TableCell>
                  <TableCell className="hidden md:table-cell text-surface-500">{a.product || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[a.status] ?? 'muted'} dot>
                      {statusLabels[a.status] ?? a.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setEditItem(a)}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(a)}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 text-red-500">
                          <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit/Create */}
      <Dialog open={!!editItem} onClose={() => setEditItem(null)}>
        <DialogHeader onClose={() => setEditItem(null)}>
          <DialogTitle>{isNew ? 'Nueva Cita' : 'Editar Cita'}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <Input
              label="Nombre del contacto *"
              value={editItem?.contactName ?? ''}
              onChange={(e) => setEditItem((p) => p ? { ...p, contactName: e.target.value } : p)}
            />
            <Input
              label="Fecha y hora *"
              type="datetime-local"
              value={editItem?.date ? new Date(editItem.date).toISOString().slice(0, 16) : ''}
              onChange={(e) => setEditItem((p) => p ? { ...p, date: new Date(e.target.value).toISOString() } : p)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Ubicación" value={editItem?.location ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, location: e.target.value } : p)} />
              <Input label="Producto" value={editItem?.product ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, product: e.target.value } : p)} />
            </div>
            <Select
              label="Estado"
              options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
              value={editItem?.status ?? 'scheduled'}
              onChange={(e) => setEditItem((p) => p ? { ...p, status: e.target.value as any } : p)}
            />
            <Textarea label="Notas" rows={3} value={editItem?.notes ?? ''} onChange={(e) => setEditItem((p) => p ? { ...p, notes: e.target.value } : p)} />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setEditItem(null)}>Cancelar</Button>
          <Button onClick={handleSave} loading={createMutation.isPending || updateMutation.isPending}>
            {isNew ? 'Crear' : 'Guardar'}
          </Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}><DialogTitle>Eliminar Cita</DialogTitle></DialogHeader>
        <DialogContent><p className="text-sm text-surface-600">¿Eliminar esta cita? No se puede deshacer.</p></DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
