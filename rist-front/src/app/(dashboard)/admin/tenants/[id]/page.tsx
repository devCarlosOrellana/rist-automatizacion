'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTenant, useUpdateTenant } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { formatDate, formatDateTime, PLAN_LABELS } from '@/lib/utils';

export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const isNew = id === 'new';

  const { data: tenant, isLoading } = useTenant(isNew ? undefined : id);
  const updateMutation = useUpdateTenant();

  const [form, setForm] = useState({
    name: '',
    slug: '',
    phone: '',
    token: '',
    plan: 'basic',
    active: true,
    expiresAt: '',
  });

  useEffect(() => {
    if (tenant) {
      setForm({
        name: tenant.name,
        slug: tenant.slug,
        phone: tenant.phone,
        token: tenant.token,
        plan: tenant.plan,
        active: tenant.active,
        expiresAt: tenant.expiresAt?.split('T')[0] ?? '',
      });
    }
  }, [tenant]);

  async function handleSave() {
    try {
      await updateMutation.mutateAsync({
        id,
        ...form,
        expiresAt: form.expiresAt || null,
      } as any);
      toast({ type: 'success', message: 'Tenant actualizado' });
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  if (isLoading && !isNew) {
    return (
      <div className="space-y-6 max-w-3xl animate-pulse">
        <div className="h-8 bg-surface-100 rounded w-48" />
        <div className="h-64 bg-surface-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/admin/tenants')}
          className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-surface-500">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-surface-900 font-heading">
            {tenant?.name ?? 'Nuevo Tenant'}
          </h1>
          {tenant && (
            <p className="text-sm text-surface-400 mt-0.5">
              ID: {tenant.id} · Creado: {formatDate(tenant.createdAt)}
            </p>
          )}
        </div>
        {tenant && (
          <Badge variant={tenant.active ? 'success' : 'danger'} dot>
            {tenant.active ? 'Activo' : 'Inactivo'}
          </Badge>
        )}
      </div>

      {/* Stats summary (for existing tenants) */}
      {tenant?._count && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-surface-200 bg-surface-0 p-4 text-center">
            <p className="text-2xl font-bold text-surface-900">{tenant._count.users}</p>
            <p className="text-xs text-surface-400 mt-0.5">Usuarios</p>
          </div>
          <div className="rounded-xl border border-surface-200 bg-surface-0 p-4 text-center">
            <p className="text-2xl font-bold text-surface-900">{tenant._count.contacts}</p>
            <p className="text-xs text-surface-400 mt-0.5">Contactos</p>
          </div>
          <div className="rounded-xl border border-surface-200 bg-surface-0 p-4 text-center">
            <p className="text-2xl font-bold text-surface-900">{tenant._count.products}</p>
            <p className="text-xs text-surface-400 mt-0.5">Productos</p>
          </div>
        </div>
      )}

      {/* Edit form */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-surface-900 mb-5">Información del Tenant</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nombre de empresa *"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <Input
                label="Slug *"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="mi-empresa"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Teléfono WhatsApp *"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="593999999999"
              />
              <Input
                label="Token WhatsApp"
                value={form.token}
                onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
                type="password"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <Input
                label="Fecha de expiración"
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              />
            </div>
            <Switch
              checked={form.active}
              onChange={(v) => setForm((f) => ({ ...f, active: v }))}
              label="Tenant activo"
            />
          </div>
        </CardContent>
      </Card>

      {/* Metadata card */}
      {tenant && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold text-surface-900 mb-4">Detalles</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-surface-500">Plan</span>
                <Badge variant="info">{PLAN_LABELS[tenant.plan]?.label ?? tenant.plan}</Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-surface-100">
                <span className="text-sm text-surface-500">Creado</span>
                <span className="text-sm text-surface-700">{formatDateTime(tenant.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-surface-100">
                <span className="text-sm text-surface-500">Actualizado</span>
                <span className="text-sm text-surface-700">{formatDateTime(tenant.updatedAt)}</span>
              </div>
              {tenant.expiresAt && (
                <div className="flex items-center justify-between py-2 border-t border-surface-100">
                  <span className="text-sm text-surface-500">Expira</span>
                  <span className="text-sm text-surface-700">{formatDate(tenant.expiresAt)}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => router.push('/admin/tenants')}>Cancelar</Button>
        <Button onClick={handleSave} loading={updateMutation.isPending}>
          Guardar Cambios
        </Button>
      </div>
    </div>
  );
}
