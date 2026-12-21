'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useContacts, useContactStats, useDeleteContact } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { STATUS_CONFIG, STEP_LABELS, timeAgo } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Contact } from '@/types';

const statusTabs = [
  { value: 'all', label: 'Todos' },
  { value: 'new', label: 'Nuevos' },
  { value: 'attending', label: 'Atendiendo' },
  { value: 'hot', label: 'Calientes' },
  { value: 'closed', label: 'Cerrados' },
  { value: 'dead', label: 'Muertos' },
];

const statCards = [
  { key: 'total', label: 'Total', icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2|M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M23 21v-2a4 4 0 0 0-3-3.87|M16 3.13a4 4 0 0 1 0 7.75', color: 'brand' },
  { key: 'nuevo', label: 'Nuevos', icon: 'M12 5v14|M5 12h14', color: 'blue' },
  { key: 'hot', label: 'Calientes', icon: 'M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10', color: 'orange' },
  { key: 'closed', label: 'Cerrados', icon: 'M22 11.08V12a10 10 0 1 1-5.93-9.14|M22 4L12 14.01l-3-3', color: 'emerald' },
];

const colorMap: Record<string, { bg: string; icon: string; text: string }> = {
  brand: { bg: 'bg-brand-50 dark:bg-brand-950', icon: 'text-brand-600 dark:text-brand-400', text: 'text-brand-700 dark:text-brand-300' },
  blue: { bg: 'bg-blue-50 dark:bg-blue-950', icon: 'text-blue-600 dark:text-blue-400', text: 'text-blue-700 dark:text-blue-300' },
  orange: { bg: 'bg-orange-50 dark:bg-orange-950', icon: 'text-orange-600 dark:text-orange-400', text: 'text-orange-700 dark:text-orange-300' },
  emerald: { bg: 'bg-emerald-50 dark:bg-emerald-950', icon: 'text-emerald-600 dark:text-emerald-400', text: 'text-emerald-700 dark:text-emerald-300' },
};

export default function ContactsPage() {
  const { data: contacts, isLoading } = useContacts();
  const { data: stats } = useContactStats();
  const deleteMutation = useDeleteContact();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

  const tabsWithCount = statusTabs.map((tab) => {
    const statsKey = tab.value === 'new' ? 'nuevo' : tab.value;
    return {
      ...tab,
      count:
        tab.value === 'all'
          ? stats?.total
          : stats?.[statsKey as keyof typeof stats] as number | undefined,
    };
  });

  const filtered = useMemo(() => {
    if (!contacts) return [];
    return contacts.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch = !search
        || c.name.toLowerCase().includes(q)
        || c.phone?.includes(search)
        || c.city?.toLowerCase().includes(q)
        || c.product?.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [contacts, search, statusFilter]);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({ type: 'success', message: 'Contacto eliminado' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar contacto' });
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Contactos</h1>
          <p className="text-surface-500 text-sm mt-0.5">Pipeline de ventas por WhatsApp</p>
        </div>
        <Link href="/contacts/new">
          <Button>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nuevo Contacto
          </Button>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => {
          const c = colorMap[card.color];
          const value = stats?.[card.key as keyof typeof stats] as number | undefined;
          return (
            <div key={card.key} className={`rounded-xl border border-surface-200 p-4 ${c.bg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-surface-500">{card.label}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`w-4 h-4 ${c.icon}`}>
                  {card.icon.split('|').map((d, i) => <path key={i} d={d} />)}
                </svg>
              </div>
              <p className={`text-2xl font-bold ${c.text}`}>
                {value !== undefined ? value : '—'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <Tabs tabs={tabsWithCount} value={statusFilter} onChange={setStatusFilter} />
        <div className="sm:ml-auto w-full sm:w-72">
          <Input
            placeholder="Buscar por nombre, teléfono, producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-surface-200 bg-surface-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden sm:table-cell">Teléfono</TableHead>
              <TableHead className="hidden md:table-cell">Producto</TableHead>
              <TableHead className="hidden md:table-cell">Ciudad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden lg:table-cell">Paso</TableHead>
              <TableHead className="hidden lg:table-cell">Último msg</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton columns={8} rows={8} />
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-surface-400">
                  {search || statusFilter !== 'all' ? 'No se encontraron contactos con esos filtros' : 'No hay contactos aún'}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    <Link href={`/contacts/${c.id}`} className="hover:text-brand-600 transition-colors">
                      {c.name}
                    </Link>
                    {c.source === 'ad' && (
                      <span className="ml-1.5 text-2xs text-purple-500 font-medium">AD</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-surface-500 text-sm">{c.phone || '—'}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {c.product ? (
                      <span className="text-sm font-medium text-surface-700">{c.product}</span>
                    ) : (
                      <span className="text-surface-400 text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-surface-500 text-sm">{c.city || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        c.status === 'closed' ? 'success'
                          : c.status === 'hot' ? 'warning'
                            : c.status === 'dead' ? 'muted'
                              : c.status === 'attending' ? 'info'
                                : 'default'
                      }
                      dot
                    >
                      {STATUS_CONFIG[c.status]?.label ?? c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {c.step ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-surface-100 text-surface-600">
                        {STEP_LABELS[c.step] ?? c.step}
                      </span>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-surface-400 text-xs">
                    {c.lastIncoming ? timeAgo(c.lastIncoming) : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/contacts/${c.id}`}>
                        <Button variant="ghost" size="icon" aria-label="Ver contacto">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" aria-label="Eliminar" onClick={() => setDeleteTarget(c)}>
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

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Contacto</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Estás seguro de eliminar a <strong>{deleteTarget?.name}</strong>? Esta acción no se puede deshacer.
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
