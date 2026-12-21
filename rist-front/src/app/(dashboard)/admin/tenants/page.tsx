'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTenants, useCreateTenant, useDeleteTenant } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { formatDate, PLAN_LABELS } from '@/lib/utils';
import type { Tenant } from '@/types';

export default function TenantsPage() {
  const { data: tenants, isLoading } = useTenants();
  const createMutation = useCreateTenant();
  const deleteMutation = useDeleteTenant();

  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', phone: '', token: '', plan: 'basic', active: true });

  const filtered = tenants?.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.phone.includes(search)
  );

  async function handleCreate() {
    try {
      await createMutation.mutateAsync(form as any);
      toast({ type: 'success', message: 'Tenant creado' });
      setShowCreate(false);
      setForm({ name: '', slug: '', phone: '', token: '', plan: 'basic', active: true });
    } catch {
      toast({ type: 'error', message: 'Error al crear tenant' });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({ type: 'success', message: 'Tenant eliminado' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  const activeTenants = tenants?.filter((t) => t.active).length ?? 0;
  const totalContacts = tenants?.reduce((s, t) => s + (t._count?.contacts ?? 0), 0) ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Tenants</h1>
          <p className="text-surface-500 text-sm mt-0.5">Gestión de empresas clientes</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Nuevo Tenant
        </Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-surface-200 bg-surface-0 p-4">
          <p className="text-xs text-surface-400 uppercase tracking-wider">Total Tenants</p>
          <p className="text-2xl font-bold text-surface-900 mt-1">{tenants?.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-surface-200 bg-surface-0 p-4">
          <p className="text-xs text-surface-400 uppercase tracking-wider">Activos</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{activeTenants}</p>
        </div>
        <div className="rounded-xl border border-surface-200 bg-surface-0 p-4">
          <p className="text-xs text-surface-400 uppercase tracking-wider">Total Contactos</p>
          <p className="text-2xl font-bold text-brand-600 mt-1">{totalContacts}</p>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Buscar tenant..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-surface-200 bg-surface-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead className="hidden sm:table-cell">Teléfono</TableHead>
              <TableHead className="hidden md:table-cell">Plan</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden lg:table-cell">Contactos</TableHead>
              <TableHead className="hidden lg:table-cell">Creado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton columns={7} rows={5} />
            ) : !filtered?.length ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-surface-400">
                  {search ? 'Sin resultados' : 'No hay tenants'}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Link href={`/admin/tenants/${t.id}`} className="font-medium text-brand-600 hover:underline">
                      {t.name}
                    </Link>
                    <p className="text-xs text-surface-400">{t.slug}</p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-surface-500 text-sm">{t.phone}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="info">{PLAN_LABELS[t.plan]?.label ?? t.plan}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.active ? 'success' : 'danger'} dot>
                      {t.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-surface-500 text-sm">
                    {t._count?.contacts ?? 0}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-surface-400 text-xs">
                    {formatDate(t.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/tenants/${t.id}`}>
                        <Button variant="ghost" size="icon">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(t)}>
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

      {/* Create Dialog */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} size="lg">
        <DialogHeader onClose={() => setShowCreate(false)}>
          <DialogTitle>Nuevo Tenant</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Nombre de empresa *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              <Input label="Slug *" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="mi-empresa" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Teléfono WhatsApp *" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="593999999999" />
              <Input label="Token WhatsApp" value={form.token} onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))} />
            </div>
            <Select
              label="Plan"
              value={form.plan}
              onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}
              options={[
                { value: 'free', label: 'Gratis' },
                { value: 'basic', label: 'Básico' },
                { value: 'pro', label: 'Pro' },
                { value: 'enterprise', label: 'Enterprise' },
              ]}
            />
            <Switch checked={form.active} onChange={(v) => setForm((f) => ({ ...f, active: v }))} label="Tenant activo" />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancelar</Button>
          <Button onClick={handleCreate} loading={createMutation.isPending}>Crear Tenant</Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Tenant</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Estás seguro de eliminar <strong>{deleteTarget?.name}</strong>? Esta acción eliminará todos los datos asociados.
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
