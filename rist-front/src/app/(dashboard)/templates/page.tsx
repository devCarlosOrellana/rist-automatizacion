'use client';

import { useState, useMemo } from 'react';
import { useAuth } from '@/providers/auth-provider';
import {
  useTemplates, useCreateTemplate, useUpdateTemplate, useDeleteTemplate,
  useTemplatesByTenant, useDefaultTemplates, useCreateDefaultTemplate,
  useUpdateDefaultTemplate, useDeleteDefaultTemplate, useDeployDefaults,
  useTenants, useCreateTemplateForTenant, useUpdateTemplateForTenant,
  useDeleteTemplateForTenant,
} from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { STEP_LABELS } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Template, Tenant } from '@/types';

/* ═══════════════════════════════════════════════════════════
   Iconos SVG
   ═══════════════════════════════════════════════════════════ */
const icons = {
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5">
      <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  ),
  copy: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  deploy: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M12 5v14M5 12l7 7 7-7" />
    </svg>
  ),
  defaults: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  tenant: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
};

/* ═══════════════════════════════════════════════════════════
   Constantes
   ═══════════════════════════════════════════════════════════ */
const stepOptions = Object.entries(STEP_LABELS).map(([value, label]) => ({ value, label }));

const stepColors: Record<string, { bg: string; text: string; border: string }> = {
  greeting: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  city:     { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  package:  { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  use:      { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  price:    { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  close:    { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  levanta:  { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

const VARIABLES_HELP = [
  { var: '{negocio}', desc: 'Nombre de tu negocio' },
  { var: '{nombre}', desc: 'Nombre del contacto' },
  { var: '{ciudad}', desc: 'Ciudad del contacto' },
  { var: '{producto}', desc: 'Producto de interés' },
  { var: '{precio}', desc: 'Precio del producto' },
  { var: '{vendedor}', desc: 'Nombre del vendedor' },
];

/* ═══════════════════════════════════════════════════════════
   Componente principal — detecta rol y delega
   ═══════════════════════════════════════════════════════════ */
export default function TemplatesPage() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN') return <AdminTemplatesView />;
  return <ClientTemplatesView />;
}

/* ═══════════════════════════════════════════════════════════
   VISTA CLIENT — crea y gestiona sus propias plantillas
   ═══════════════════════════════════════════════════════════ */
function ClientTemplatesView() {
  const { data: templates, isLoading } = useTemplates();
  const createMutation = useCreateTemplate();
  const updateMutation = useUpdateTemplate();
  const deleteMutation = useDeleteTemplate();

  const [editItem, setEditItem] = useState<Partial<Template> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null);
  const [filterStep, setFilterStep] = useState('__all__');
  const isNew = editItem ? !editItem.id : false;

  const total = templates?.length ?? 0;
  const active = templates?.filter((t) => t.active).length ?? 0;

  const filtered = useMemo(() => {
    if (!templates) return [];
    if (filterStep === '__all__') return templates;
    return templates.filter((t) => t.step === filterStep);
  }, [templates, filterStep]);

  const grouped = useMemo(() => groupByStep(filtered), [filtered]);

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        const { tenantId: _t, id: _i, createdAt: _c, updatedAt: _u, isDefault: _d, ...createPayload } = editItem as Template;
        if (!createPayload.product) delete createPayload.product;
        await createMutation.mutateAsync(createPayload as any);
        toast({ type: 'success', message: 'Plantilla creada' });
      } else {
        const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Template;
        if (!payload.product) delete payload.product;
        await updateMutation.mutateAsync(payload as any);
        toast({ type: 'success', message: 'Plantilla actualizada' });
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
      toast({ type: 'success', message: 'Plantilla eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  function handleDuplicate(t: Template) {
    setEditItem({
      step: t.step,
      product: t.product ?? '',
      content: t.content,
      order: (t.order ?? 0) + 1,
      active: true,
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Mis Plantillas</h1>
          <p className="text-surface-500 text-sm mt-0.5">Mensajes automáticos por paso del flujo de ventas</p>
        </div>
        <Button onClick={() => setEditItem({ step: 'greeting', product: '', content: '', order: 0, active: true })}>
          {icons.plus}
          <span className="ml-1.5">Nueva Plantilla</span>
        </Button>
      </div>

      {/* Stats */}
      <StatsRow total={total} active={active} stepsCount={Object.keys(grouped).length} isLoading={isLoading} />

      {/* Filtro por paso */}
      <StepFilter
        templates={templates ?? []}
        filterStep={filterStep}
        onFilter={setFilterStep}
      />

      {/* Lista */}
      <TemplateList
        grouped={grouped}
        isLoading={isLoading}
        filterStep={filterStep}
        onEdit={(t) => setEditItem({ ...t })}
        onDuplicate={handleDuplicate}
        onDelete={setDeleteTarget}
        showProduct
      />

      {/* Variables */}
      <VariablesHelp />

      {/* Dialog Crear/Editar */}
      <TemplateDialog
        editItem={editItem}
        isNew={isNew}
        onClose={() => setEditItem(null)}
        onChange={setEditItem}
        onSave={handleSave}
        isSaving={createMutation.isPending || updateMutation.isPending}
        showProduct
      />

      {/* Dialog Eliminar */}
      <DeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDelete={handleDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   VISTA ADMIN — tabs: Por Defecto | Por Tenant
   ═══════════════════════════════════════════════════════════ */
function AdminTemplatesView() {
  const [activeTab, setActiveTab] = useState<'defaults' | 'tenants'>('tenants');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900 font-heading">Plantillas de Mensajes</h1>
        <p className="text-surface-500 text-sm mt-0.5">Gestiona plantillas por defecto y las de cada tenant</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface-100 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('tenants')}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'tenants'
              ? 'bg-surface-0 text-surface-900 shadow-sm'
              : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          {icons.tenant}
          <span>Por Tenant</span>
        </button>
        <button
          onClick={() => setActiveTab('defaults')}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'defaults'
              ? 'bg-surface-0 text-surface-900 shadow-sm'
              : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          {icons.defaults}
          <span>Por Defecto</span>
        </button>
      </div>

      {activeTab === 'defaults' ? <AdminDefaultsTab /> : <AdminTenantTab />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TAB: Plantillas por Tenant (Admin)
   ═══════════════════════════════════════════════════════════ */
function AdminTenantTab() {
  const { data: tenants, isLoading: loadingTenants } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const { data: templates, isLoading: loadingTemplates } = useTemplatesByTenant(selectedTenantId || undefined);
  const deployMutation = useDeployDefaults();

  const createMutation = useCreateTemplateForTenant();
  const updateMutation = useUpdateTemplateForTenant();
  const deleteMutationForTenant = useDeleteTemplateForTenant();

  const [editItem, setEditItem] = useState<Partial<Template> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null);
  const [filterStep, setFilterStep] = useState('__all__');
  const isNew = editItem ? !editItem.id : false;

  const selectedTenant = tenants?.find((t) => t.id === selectedTenantId);

  const filtered = useMemo(() => {
    if (!templates) return [];
    if (filterStep === '__all__') return templates;
    return templates.filter((t) => t.step === filterStep);
  }, [templates, filterStep]);

  const grouped = useMemo(() => groupByStep(filtered), [filtered]);

  async function handleSave() {
    if (!editItem || !selectedTenantId) return;
    try {
      if (isNew) {
        const { tenantId: _t, id: _i, createdAt: _c, updatedAt: _u, isDefault: _d, product: _p, ...createPayload } = editItem as Template;
        await createMutation.mutateAsync({ ...createPayload, tenantId: selectedTenantId } as any);
        toast({ type: 'success', message: 'Plantilla creada' });
      } else {
        const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, product: _p, ...payload } = editItem as Template;
        await updateMutation.mutateAsync({ ...payload, tenantId: selectedTenantId } as any);
        toast({ type: 'success', message: 'Plantilla actualizada' });
      }
      setEditItem(null);
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  async function handleDelete() {
    if (!deleteTarget || !selectedTenantId) return;
    try {
      await deleteMutationForTenant.mutateAsync({ id: deleteTarget.id, tenantId: selectedTenantId });
      toast({ type: 'success', message: 'Plantilla eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  async function handleDeploy() {
    if (!selectedTenantId) return;
    try {
      const result = await deployMutation.mutateAsync(selectedTenantId);
      toast({ type: 'success', message: result.message || 'Plantillas desplegadas' });
    } catch {
      toast({ type: 'error', message: 'Error al desplegar plantillas' });
    }
  }

  const tenantOptions = (tenants ?? []).map((t) => ({
    value: t.id,
    label: `${t.name} (${t.slug})`,
  }));

  return (
    <div className="space-y-5">
      {/* Selector de Tenant */}
      <div className="rounded-xl border border-surface-200 bg-surface-0 p-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <Select
              label="Seleccionar Tenant"
              options={tenantOptions}
              value={selectedTenantId}
              onChange={(e) => {
                setSelectedTenantId(e.target.value);
                setFilterStep('__all__');
              }}
              placeholder="-- Selecciona un tenant --"
            />
          </div>
          {selectedTenantId && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleDeploy}
                loading={deployMutation.isPending}
              >
                {icons.deploy}
                <span className="ml-1.5">Copiar Defaults</span>
              </Button>
              <Button onClick={() => setEditItem({ step: 'greeting', content: '', order: 0, active: true })}>
                {icons.plus}
                <span className="ml-1.5">Nueva</span>
              </Button>
            </div>
          )}
        </div>
        {selectedTenant && (
          <div className="mt-3 flex items-center gap-2">
            <Badge variant={selectedTenant.active ? 'success' : 'muted'} dot>
              {selectedTenant.active ? 'Activo' : 'Inactivo'}
            </Badge>
            <span className="text-xs text-surface-400">Plan: {selectedTenant.plan}</span>
          </div>
        )}
      </div>

      {!selectedTenantId ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center mb-4">
              <span className="text-surface-400">{icons.tenant}</span>
            </div>
            <p className="text-surface-500 mb-1">Selecciona un tenant</p>
            <p className="text-surface-400 text-sm">
              Elige un tenant para ver y gestionar sus plantillas de mensajes.
            </p>
          </CardContent>
        </Card>
      ) : loadingTemplates ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* Stats del tenant */}
          <StatsRow
            total={templates?.length ?? 0}
            active={templates?.filter((t) => t.active).length ?? 0}
            stepsCount={Object.keys(grouped).length}
            isLoading={false}
          />

          {/* Filtro */}
          <StepFilter
            templates={templates ?? []}
            filterStep={filterStep}
            onFilter={setFilterStep}
          />

          {/* Lista — sin producto para admin */}
          <TemplateList
            grouped={grouped}
            isLoading={false}
            filterStep={filterStep}
            onEdit={(t) => setEditItem({ ...t })}
            onDuplicate={(t) => setEditItem({
              step: t.step,
              content: t.content,
              order: (t.order ?? 0) + 1,
              active: true,
            })}
            onDelete={setDeleteTarget}
            showProduct={false}
          />

          <VariablesHelp />
        </>
      )}

      {/* Dialog — sin campo producto para admin */}
      <TemplateDialog
        editItem={editItem}
        isNew={isNew}
        onClose={() => setEditItem(null)}
        onChange={setEditItem}
        onSave={handleSave}
        isSaving={createMutation.isPending || updateMutation.isPending}
        showProduct={false}
      />

      <DeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDelete={handleDelete}
        isDeleting={deleteMutationForTenant.isPending}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TAB: Plantillas por Defecto (Admin)
   ═══════════════════════════════════════════════════════════ */
function AdminDefaultsTab() {
  const { data: defaults, isLoading } = useDefaultTemplates();
  const createMutation = useCreateDefaultTemplate();
  const updateMutation = useUpdateDefaultTemplate();
  const deleteMutation = useDeleteDefaultTemplate();

  const [editItem, setEditItem] = useState<Partial<Template> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null);
  const [filterStep, setFilterStep] = useState('__all__');
  const isNew = editItem ? !editItem.id : false;

  const total = defaults?.length ?? 0;
  const active = defaults?.filter((t) => t.active).length ?? 0;

  const filtered = useMemo(() => {
    if (!defaults) return [];
    if (filterStep === '__all__') return defaults;
    return defaults.filter((t) => t.step === filterStep);
  }, [defaults, filterStep]);

  const grouped = useMemo(() => groupByStep(filtered), [filtered]);

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        const { tenantId: _t, id: _i, createdAt: _c, updatedAt: _u, isDefault: _d, product: _p, ...createPayload } = editItem as Template;
        await createMutation.mutateAsync(createPayload as any);
        toast({ type: 'success', message: 'Plantilla por defecto creada' });
      } else {
        const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, product: _p, ...payload } = editItem as Template;
        await updateMutation.mutateAsync(payload as any);
        toast({ type: 'success', message: 'Plantilla por defecto actualizada' });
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
      toast({ type: 'success', message: 'Plantilla por defecto eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  return (
    <div className="space-y-5">
      {/* Info box */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex gap-3">
          <div className="shrink-0 mt-0.5 text-amber-500">{icons.defaults}</div>
          <div>
            <p className="text-sm font-medium text-amber-800">Plantillas por Defecto</p>
            <p className="text-xs text-amber-600 mt-1">
              Estas plantillas se pueden copiar a cualquier tenant con el botón "Copiar Defaults" en la pestaña "Por Tenant".
              Son las bases que tus clientes personalizan después.
            </p>
          </div>
        </div>
      </div>

      {/* Header con botón */}
      <div className="flex justify-end">
        <Button onClick={() => setEditItem({ step: 'greeting', content: '', order: 0, active: true })}>
          {icons.plus}
          <span className="ml-1.5">Nueva Default</span>
        </Button>
      </div>

      {/* Stats */}
      <StatsRow total={total} active={active} stepsCount={Object.keys(grouped).length} isLoading={isLoading} />

      {/* Filtro */}
      <StepFilter
        templates={defaults ?? []}
        filterStep={filterStep}
        onFilter={setFilterStep}
      />

      {/* Lista — sin producto */}
      <TemplateList
        grouped={grouped}
        isLoading={isLoading}
        filterStep={filterStep}
        onEdit={(t) => setEditItem({ ...t })}
        onDuplicate={(t) => setEditItem({
          step: t.step,
          content: t.content,
          order: (t.order ?? 0) + 1,
          active: true,
        })}
        onDelete={setDeleteTarget}
        showProduct={false}
      />

      <VariablesHelp />

      {/* Dialogs — sin campo producto */}
      <TemplateDialog
        editItem={editItem}
        isNew={isNew}
        onClose={() => setEditItem(null)}
        onChange={setEditItem}
        onSave={handleSave}
        isSaving={createMutation.isPending || updateMutation.isPending}
        showProduct={false}
      />

      <DeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDelete={handleDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Componentes compartidos
   ═══════════════════════════════════════════════════════════ */

function groupByStep(items: Template[]): Record<string, Template[]> {
  const g: Record<string, Template[]> = {};
  const stepOrder = ['greeting', 'city', 'package', 'use', 'price', 'close', 'levanta'];
  for (const step of stepOrder) {
    const stepItems = items.filter((t) => t.step === step);
    if (stepItems.length > 0) g[step] = stepItems;
  }
  for (const t of items) {
    if (!stepOrder.includes(t.step)) {
      if (!g[t.step]) g[t.step] = [];
      g[t.step].push(t);
    }
  }
  return g;
}

function StatsRow({ total, active, stepsCount, isLoading }: {
  total: number; active: number; stepsCount: number; isLoading: boolean;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
        <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Total</p>
        <p className="text-2xl font-bold mt-1 text-surface-700">
          {isLoading ? <Skeleton className="h-7 w-8" /> : total}
        </p>
      </div>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Activas</p>
        <p className="text-2xl font-bold mt-1 text-emerald-700">
          {isLoading ? <Skeleton className="h-7 w-8" /> : active}
        </p>
      </div>
      <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
        <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Inactivas</p>
        <p className="text-2xl font-bold mt-1 text-surface-500">
          {isLoading ? <Skeleton className="h-7 w-8" /> : total - active}
        </p>
      </div>
      <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
        <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Pasos con plantilla</p>
        <p className="text-2xl font-bold mt-1 text-violet-700">
          {isLoading ? <Skeleton className="h-7 w-8" /> : stepsCount}
        </p>
      </div>
    </div>
  );
}

function StepFilter({ templates, filterStep, onFilter }: {
  templates: Template[]; filterStep: string; onFilter: (step: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={() => onFilter('__all__')}
        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
          filterStep === '__all__'
            ? 'bg-surface-900 text-white border-surface-900'
            : 'bg-surface-0 text-surface-600 border-surface-200 hover:border-surface-300'
        }`}
      >
        Todos
      </button>
      {stepOptions.map((opt) => {
        const colors = stepColors[opt.value] ?? { bg: 'bg-surface-50', text: 'text-surface-700', border: 'border-surface-200' };
        const isActive = filterStep === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onFilter(opt.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              isActive
                ? `${colors.bg} ${colors.text} ${colors.border} ring-2 ring-offset-1 ring-current/20`
                : `bg-surface-0 text-surface-600 border-surface-200 hover:${colors.bg} hover:${colors.text}`
            }`}
          >
            {opt.label}
            <span className="ml-1.5 opacity-60">
              {templates.filter((t) => t.step === opt.value).length}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TemplateList({ grouped, isLoading, filterStep, onEdit, onDuplicate, onDelete, showProduct }: {
  grouped: Record<string, Template[]>;
  isLoading: boolean;
  filterStep: string;
  onEdit: (t: Template) => void;
  onDuplicate: (t: Template) => void;
  onDelete: (t: Template) => void;
  showProduct: boolean;
}) {
  if (isLoading) return <LoadingSkeleton />;

  if (Object.keys(grouped).length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center mb-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-6 h-6 text-surface-400">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </div>
          <p className="text-surface-500 mb-1">
            {filterStep !== '__all__'
              ? `No hay plantillas para "${STEP_LABELS[filterStep] ?? filterStep}"`
              : 'No hay plantillas aún'}
          </p>
          <p className="text-surface-400 text-sm">
            Crea plantillas para automatizar las respuestas del bot en cada paso.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([step, items]) => {
        const colors = stepColors[step] ?? { bg: 'bg-surface-50', text: 'text-surface-700', border: 'border-surface-200' };
        return (
          <div key={step}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-lg ${colors.bg} ${colors.text} ${colors.border} border`}>
                {STEP_LABELS[step] ?? step}
              </span>
              <span className="text-xs text-surface-400">
                {items.length} plantilla{items.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="space-y-2">
              {items.sort((a, b) => a.order - b.order).map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl border bg-surface-0 p-4 hover:shadow-md hover:border-surface-300 transition-all ${
                    t.active ? 'border-surface-200' : 'border-surface-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-surface-800 whitespace-pre-wrap leading-relaxed">
                        {t.content}
                      </p>
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <Badge variant={t.active ? 'success' : 'muted'} dot>
                          {t.active ? 'Activa' : 'Inactiva'}
                        </Badge>
                        {showProduct && t.product && (
                          <Badge variant="info">{t.product}</Badge>
                        )}
                        <span className="text-xs text-surface-400">Variante #{t.order}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => onDuplicate(t)} className="p-2 rounded-lg text-surface-400 hover:text-violet-600 hover:bg-violet-50 transition-colors" title="Duplicar">
                        {icons.copy}
                      </button>
                      <button onClick={() => onEdit(t)} className="p-2 rounded-lg text-surface-400 hover:text-brand-600 hover:bg-brand-50 transition-colors" title="Editar">
                        {icons.edit}
                      </button>
                      <button onClick={() => onDelete(t)} className="p-2 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Eliminar">
                        {icons.trash}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function VariablesHelp() {
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex gap-3">
        <div className="shrink-0 mt-0.5 text-blue-500">{icons.info}</div>
        <div>
          <p className="text-sm font-medium text-blue-800">Variables disponibles</p>
          <p className="text-xs text-blue-600 mt-1">
            Usa estas variables en tus plantillas. Se reemplazan automáticamente al enviar el mensaje.
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {VARIABLES_HELP.map((v) => (
              <span key={v.var} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/60 border border-blue-200 rounded text-xs" title={v.desc}>
                <code className="text-blue-700 font-mono font-medium">{v.var}</code>
                <span className="text-blue-500 hidden sm:inline">— {v.desc}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateDialog({ editItem, isNew, onClose, onChange, onSave, isSaving, showProduct }: {
  editItem: Partial<Template> | null;
  isNew: boolean;
  onClose: () => void;
  onChange: (item: Partial<Template> | null) => void;
  onSave: () => void;
  isSaving: boolean;
  showProduct: boolean;
}) {
  return (
    <Dialog open={!!editItem} onClose={onClose} size="lg">
      <DialogHeader onClose={onClose}>
        <DialogTitle>{isNew ? 'Nueva Plantilla' : 'Editar Plantilla'}</DialogTitle>
      </DialogHeader>
      <DialogContent>
        {editItem && (
          <div className="space-y-4">
            <div className={`grid grid-cols-1 ${showProduct ? 'sm:grid-cols-2' : ''} gap-4`}>
              <Select
                label="Paso del flujo"
                options={stepOptions}
                value={editItem.step ?? 'greeting'}
                onChange={(e) => onChange({ ...editItem, step: e.target.value })}
              />
              {showProduct && (
                <Input
                  label="Producto (opcional)"
                  placeholder="Ej: Triciclo, Trotadora..."
                  value={editItem.product ?? ''}
                  onChange={(e) => onChange({ ...editItem, product: e.target.value })}
                  hint="Deja vacío para aplicar a todos los productos"
                />
              )}
            </div>

            <Textarea
              label="Contenido del mensaje"
              rows={5}
              value={editItem.content ?? ''}
              onChange={(e) => onChange({ ...editItem, content: e.target.value })}
              placeholder="Hola {nombre}! Bienvenido a {negocio}. ¿De qué ciudad nos escribe?"
            />
            <p className="text-xs text-surface-400 -mt-2">
              Variables: {VARIABLES_HELP.map((v) => v.var).join(', ')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <Input
                label="Número de variante"
                type="number"
                value={editItem.order ?? 0}
                onChange={(e) => onChange({ ...editItem, order: parseInt(e.target.value) || 0 })}
                hint="Varias plantillas del mismo paso se eligen al azar"
              />
              <div className="pb-1">
                <Switch
                  checked={editItem.active ?? true}
                  onChange={(v) => onChange({ ...editItem, active: v })}
                  label="Plantilla activa"
                />
              </div>
            </div>
          </div>
        )}
      </DialogContent>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={onSave} loading={isSaving}>
          {isNew ? 'Crear Plantilla' : 'Guardar Cambios'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function DeleteDialog({ target, onClose, onDelete, isDeleting }: {
  target: Template | null;
  onClose: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  return (
    <Dialog open={!!target} onClose={onClose} size="sm">
      <DialogHeader onClose={onClose}>
        <DialogTitle>Eliminar Plantilla</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <p className="text-sm text-surface-600">
          ¿Eliminar esta plantilla del paso <strong>{STEP_LABELS[target?.step ?? ''] ?? target?.step}</strong>?
          Esta acción no se puede deshacer.
        </p>
      </DialogContent>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="danger" onClick={onDelete} loading={isDeleting}>
          Eliminar
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5">
          <Skeleton className="h-4 w-20 mb-3" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      ))}
    </div>
  );
}
