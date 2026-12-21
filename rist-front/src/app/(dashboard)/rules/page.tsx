'use client';

import { useState, useMemo } from 'react';
import { useAuth } from '@/providers/auth-provider';
import {
  useRules, useCreateRule, useUpdateRule, useDeleteRule,
  useRulesByTenant, useDefaultRules, useCreateDefaultRule,
  useUpdateDefaultRule, useDeleteDefaultRule, useDeployDefaultRules,
  useTenants, useCreateRuleForTenant, useUpdateRuleForTenant,
  useDeleteRuleForTenant,
} from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import type { Rule, Tenant } from '@/types';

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
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  zap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  messageCircle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  ),
};

/* ═══════════════════════════════════════════════════════════
   Catálogo de reglas conocidas
   ═══════════════════════════════════════════════════════════ */

interface RuleDef {
  key: string;
  label: string;
  description: string;
  category: 'messages' | 'flow' | 'timing' | 'general';
  defaultValue: string;
}

const RULE_CATALOG: RuleDef[] = [
  { key: 'no_regreeting', label: 'No re-saludar', description: 'No enviar saludo a contactos que ya fueron atendidos previamente', category: 'messages', defaultValue: 'true' },
  { key: 'no_disculpe', label: 'Sin "disculpe"', description: 'Evitar frases de disculpa en los mensajes automáticos del bot', category: 'messages', defaultValue: 'true' },
  { key: 'formal_tone', label: 'Tono formal', description: 'Usar un tono formal en lugar de coloquial en los mensajes', category: 'messages', defaultValue: 'false' },
  { key: 'include_emojis', label: 'Incluir emojis', description: 'Usar emojis en los mensajes automáticos', category: 'messages', defaultValue: 'true' },
  { key: 'city_first', label: 'Ciudad primero', description: 'Preguntar la ciudad antes del catálogo de productos', category: 'flow', defaultValue: 'true' },
  { key: 'skip_use', label: 'Saltar paso "uso"', description: 'No preguntar para qué usará el producto', category: 'flow', defaultValue: 'false' },
  { key: 'auto_close', label: 'Cierre automático', description: 'Intentar cerrar la venta automáticamente al llegar al paso de precio', category: 'flow', defaultValue: 'false' },
  { key: 'require_phone', label: 'Requerir teléfono', description: 'Pedir número de teléfono antes de avanzar en el flujo', category: 'flow', defaultValue: 'false' },
  { key: 'daily_limit', label: 'Límite diario', description: 'Número máximo de mensajes proactivos por día', category: 'timing', defaultValue: '50' },
  { key: 'response_delay', label: 'Delay de respuesta (seg)', description: 'Segundos de espera antes de enviar la respuesta automática', category: 'timing', defaultValue: '3' },
  { key: 'followup_hours', label: 'Horas para seguimiento', description: 'Horas de espera antes de enviar mensaje de seguimiento', category: 'timing', defaultValue: '24' },
  { key: 'business_hours_only', label: 'Solo horario laboral', description: 'Enviar mensajes automáticos únicamente en horario de atención', category: 'timing', defaultValue: 'true' },
  { key: 'ai_enabled', label: 'IA habilitada', description: 'Permitir respuestas generadas por inteligencia artificial', category: 'general', defaultValue: 'true' },
  { key: 'log_conversations', label: 'Registrar conversaciones', description: 'Guardar historial de conversaciones en la base de datos', category: 'general', defaultValue: 'true' },
  { key: 'notify_hot_leads', label: 'Notificar leads calientes', description: 'Enviar notificación cuando un contacto pasa a estado "caliente"', category: 'general', defaultValue: 'true' },
];

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: { bg: string; text: string; border: string } }> = {
  messages: { label: 'Mensajes', icon: icons.messageCircle, color: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' } },
  flow: { label: 'Flujo de Venta', icon: icons.zap, color: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' } },
  timing: { label: 'Tiempos y Límites', icon: icons.clock, color: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' } },
  general: { label: 'General', icon: icons.settings, color: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' } },
};

function getRuleDef(key: string): RuleDef | undefined {
  return RULE_CATALOG.find((r) => r.key === key);
}
function getCategoryForKey(key: string): string {
  return getRuleDef(key)?.category ?? 'general';
}
function isBooleanValue(value: string): boolean {
  return value === 'true' || value === 'false';
}

/* ═══════════════════════════════════════════════════════════
   Componente de tarjeta de regla reutilizable
   ═══════════════════════════════════════════════════════════ */
function RuleCard({
  rule,
  onToggle,
  onEdit,
  onDelete,
}: {
  rule: Rule;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const def = getRuleDef(rule.key);
  return (
    <div
      className={`rounded-xl border bg-surface-0 p-4 hover:shadow-md hover:border-surface-300 transition-all ${
        rule.active ? 'border-surface-200' : 'border-surface-200 opacity-60'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-semibold text-surface-900">{def?.label ?? rule.key}</p>
            <code className="text-2xs font-mono text-surface-400 bg-surface-100 px-1.5 py-0.5 rounded">{rule.key}</code>
          </div>
          <p className="text-xs text-surface-500 mb-2">{def?.description ?? 'Regla personalizada'}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant={rule.active ? 'success' : 'muted'} dot>{rule.active ? 'Activa' : 'Inactiva'}</Badge>
            {isBooleanValue(rule.value) ? (
              <Badge variant={rule.value === 'true' ? 'info' : 'muted'}>{rule.value === 'true' ? 'Sí' : 'No'}</Badge>
            ) : (
              <span className="text-xs text-surface-600 font-medium bg-surface-100 px-2 py-0.5 rounded-lg">Valor: {rule.value}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Switch checked={rule.active} onChange={onToggle} />
          <button onClick={onEdit} className="p-2 rounded-lg text-surface-400 hover:text-brand-600 hover:bg-brand-50 transition-colors" title="Editar">{icons.edit}</button>
          <button onClick={onDelete} className="p-2 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Eliminar">{icons.trash}</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Componente de lista agrupada
   ═══════════════════════════════════════════════════════════ */
function GroupedRulesList({
  rules,
  search,
  filterCategory,
  onToggle,
  onEdit,
  onDelete,
}: {
  rules: Rule[];
  search: string;
  filterCategory: string;
  onToggle: (r: Rule) => void;
  onEdit: (r: Rule) => void;
  onDelete: (r: Rule) => void;
}) {
  const grouped = useMemo(() => {
    const filtered = rules.filter((r) => {
      const def = getRuleDef(r.key);
      const matchSearch = !search ||
        r.key.toLowerCase().includes(search.toLowerCase()) ||
        r.value.toLowerCase().includes(search.toLowerCase()) ||
        (def?.label ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (def?.description ?? '').toLowerCase().includes(search.toLowerCase());
      const matchCategory = filterCategory === '__all__' || getCategoryForKey(r.key) === filterCategory;
      return matchSearch && matchCategory;
    });
    const g: Record<string, Rule[]> = {};
    for (const cat of ['messages', 'flow', 'timing', 'general']) {
      const items = filtered.filter((r) => getCategoryForKey(r.key) === cat);
      if (items.length > 0) g[cat] = items;
    }
    return g;
  }, [rules, search, filterCategory]);

  if (Object.keys(grouped).length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center mb-4">
            <span className="text-surface-400">{icons.shield}</span>
          </div>
          <p className="text-surface-500 mb-1">
            {search || filterCategory !== '__all__' ? 'No se encontraron reglas con ese filtro' : 'No hay reglas configuradas'}
          </p>
          <p className="text-surface-400 text-sm">
            {search || filterCategory !== '__all__' ? 'Intenta cambiar los filtros de búsqueda.' : 'Crea reglas para controlar el comportamiento del bot.'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([category, categoryRules]) => {
        const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.general;
        return (
          <div key={category}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg ${cfg.color.bg} ${cfg.color.text} ${cfg.color.border} border`}>
                <span className="w-4 h-4">{cfg.icon}</span>
                {cfg.label}
              </span>
              <span className="text-xs text-surface-400">{categoryRules.length} regla{categoryRules.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="space-y-2">
              {categoryRules.map((rule) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  onToggle={() => onToggle(rule)}
                  onEdit={() => onEdit(rule)}
                  onDelete={() => onDelete(rule)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Barra de filtros
   ═══════════════════════════════════════════════════════════ */
function FilterBar({
  search, setSearch, filterCategory, setFilterCategory,
}: {
  search: string; setSearch: (v: string) => void;
  filterCategory: string; setFilterCategory: (v: string) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400">{icons.search}</div>
        <input
          type="text"
          placeholder="Buscar reglas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-surface-200 bg-surface-0 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 transition-all"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCategory('__all__')}
          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
            filterCategory === '__all__'
              ? 'bg-surface-900 text-white border-surface-900'
              : 'bg-surface-0 text-surface-600 border-surface-200 hover:border-surface-300'
          }`}
        >Todas</button>
        {Object.entries(CATEGORY_CONFIG).map(([cat, cfg]) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
              filterCategory === cat
                ? `${cfg.color.bg} ${cfg.color.text} ${cfg.color.border} ring-2 ring-offset-1 ring-current/20`
                : 'bg-surface-0 text-surface-600 border-surface-200 hover:border-surface-300'
            }`}
          >{cfg.label}</button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Dialog Crear/Editar regla
   ═══════════════════════════════════════════════════════════ */
function RuleFormDialog({
  open, onClose, editItem, setEditItem,
  isNew, availableNewRules,
  onSave, saving,
}: {
  open: boolean; onClose: () => void;
  editItem: Partial<Rule> | null; setEditItem: (v: Partial<Rule> | null) => void;
  isNew: boolean; availableNewRules: RuleDef[];
  onSave: () => void; saving: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogHeader onClose={onClose}>
        <DialogTitle>{isNew ? 'Nueva Regla' : 'Editar Regla'}</DialogTitle>
      </DialogHeader>
      <DialogContent>
        {editItem && (
          <div className="space-y-4">
            {isNew ? (
              availableNewRules.length > 0 ? (
                <Select
                  label="Tipo de regla"
                  options={[
                    ...availableNewRules.map((r) => ({ value: r.key, label: `${r.label} (${r.key})` })),
                    { value: '__custom__', label: '-- Personalizada --' },
                  ]}
                  value={editItem.key && !availableNewRules.find((r) => r.key === editItem.key) ? '__custom__' : editItem.key ?? ''}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setEditItem({ ...editItem, key: '', value: '' });
                    } else {
                      const def = getRuleDef(e.target.value);
                      setEditItem({ ...editItem, key: e.target.value, value: def?.defaultValue ?? '' });
                    }
                  }}
                />
              ) : (
                <Input
                  label="Clave de la regla"
                  placeholder="mi_regla_personalizada"
                  value={editItem.key ?? ''}
                  onChange={(e) => setEditItem({ ...editItem, key: e.target.value })}
                  hint="Usa snake_case sin espacios"
                />
              )
            ) : (
              <div>
                <p className="text-xs text-surface-500 mb-1">Clave</p>
                <code className="text-sm font-mono text-surface-700 bg-surface-100 px-3 py-2 rounded-lg block">{editItem.key}</code>
              </div>
            )}

            {/* Si es custom key (nuevo) */}
            {isNew && editItem.key === '' && (
              <Input
                label="Clave personalizada"
                placeholder="mi_regla_personalizada"
                value=""
                onChange={(e) => setEditItem({ ...editItem, key: e.target.value })}
                hint="Usa snake_case sin espacios"
              />
            )}

            {editItem.key && getRuleDef(editItem.key) && (
              <div className="rounded-lg bg-surface-50 border border-surface-200 p-3">
                <p className="text-xs text-surface-500 mb-0.5">Descripción</p>
                <p className="text-sm text-surface-700">{getRuleDef(editItem.key)?.description}</p>
              </div>
            )}

            <div>
              <Input
                label="Valor"
                placeholder="true, false, o un valor numérico"
                value={editItem.value ?? ''}
                onChange={(e) => setEditItem({ ...editItem, value: e.target.value })}
                hint={isBooleanValue(editItem.value ?? '') ? 'Valor booleano: "true" o "false"' : 'Puede ser texto, número, o true/false'}
              />
              {(isBooleanValue(editItem.value ?? '') || !editItem.value) && (
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setEditItem({ ...editItem, value: 'true' })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      editItem.value === 'true' ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-surface-0 text-surface-500 border-surface-200 hover:border-surface-300'
                    }`}
                  >Verdadero</button>
                  <button
                    type="button"
                    onClick={() => setEditItem({ ...editItem, value: 'false' })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      editItem.value === 'false' ? 'bg-red-50 text-red-700 border-red-300' : 'bg-surface-0 text-surface-500 border-surface-200 hover:border-surface-300'
                    }`}
                  >Falso</button>
                </div>
              )}
            </div>

            <Switch
              checked={editItem.active ?? true}
              onChange={(v) => setEditItem({ ...editItem, active: v })}
              label="Regla activa"
            />
          </div>
        )}
      </DialogContent>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={onSave} loading={saving} disabled={!editItem?.key || !editItem?.value}>
          {isNew ? 'Crear Regla' : 'Guardar Cambios'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

/* ═══════════════════════════════════════════════════════════
   Vista ADMIN
   ═══════════════════════════════════════════════════════════ */
function AdminView() {
  const [tab, setTab] = useState<'tenant' | 'defaults'>('tenant');
  const [selectedTenantId, setSelectedTenantId] = useState('');

  const { data: tenants, isLoading: loadingTenants } = useTenants();
  const { data: tenantRules, isLoading: loadingTenantRules } = useRulesByTenant(selectedTenantId || undefined);
  const { data: defaultRules, isLoading: loadingDefaults } = useDefaultRules();

  const createForTenant = useCreateRuleForTenant();
  const updateForTenant = useUpdateRuleForTenant();
  const deleteForTenant = useDeleteRuleForTenant();
  const createDefault = useCreateDefaultRule();
  const updateDefault = useUpdateDefaultRule();
  const deleteDefaultMut = useDeleteDefaultRule();
  const deployMutation = useDeployDefaultRules();

  const [editItem, setEditItem] = useState<Partial<Rule> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Rule | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('__all__');
  const isNew = editItem ? !editItem.id : false;
  const isDefaultTab = tab === 'defaults';

  const currentRules = isDefaultTab ? (defaultRules ?? []) : (tenantRules ?? []);
  const isLoading = isDefaultTab ? loadingDefaults : loadingTenantRules;

  const availableNewRules = useMemo(() => {
    const existingKeys = new Set(currentRules.map((r) => r.key));
    return RULE_CATALOG.filter((r) => !existingKeys.has(r.key));
  }, [currentRules]);

  const tenantOptions = useMemo(() =>
    (tenants ?? []).map((t) => ({ value: t.id, label: t.name })),
    [tenants],
  );

  async function handleToggle(rule: Rule) {
    try {
      if (isDefaultTab) {
        await updateDefault.mutateAsync({ id: rule.id, active: !rule.active } as any);
      } else {
        await updateForTenant.mutateAsync({ id: rule.id, tenantId: selectedTenantId, active: !rule.active } as any);
      }
      toast({ type: 'success', message: `Regla ${!rule.active ? 'activada' : 'desactivada'}` });
    } catch {
      toast({ type: 'error', message: 'Error al actualizar' });
    }
  }

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isDefaultTab) {
        if (isNew) {
          const { id: _i, tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
          await createDefault.mutateAsync(payload as any);
        } else {
          const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
          await updateDefault.mutateAsync(payload as any);
        }
      } else {
        if (isNew) {
          const { id: _i, tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
          await createForTenant.mutateAsync({ ...payload, tenantId: selectedTenantId } as any);
        } else {
          const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
          await updateForTenant.mutateAsync({ ...payload, tenantId: selectedTenantId } as any);
        }
      }
      toast({ type: 'success', message: isNew ? 'Regla creada' : 'Regla actualizada' });
      setEditItem(null);
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      if (isDefaultTab) {
        await deleteDefaultMut.mutateAsync(deleteTarget.id);
      } else {
        await deleteForTenant.mutateAsync({ id: deleteTarget.id, tenantId: selectedTenantId });
      }
      toast({ type: 'success', message: 'Regla eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  async function handleDeploy() {
    if (!selectedTenantId) return;
    try {
      const res = await deployMutation.mutateAsync(selectedTenantId);
      toast({ type: 'success', message: res.message });
    } catch {
      toast({ type: 'error', message: 'Error al desplegar reglas' });
    }
  }

  function handleNewRule() {
    if (availableNewRules.length > 0) {
      const first = availableNewRules[0];
      setEditItem({ key: first.key, value: first.defaultValue, active: true });
    } else {
      setEditItem({ key: '', value: '', active: true });
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Reglas de Automatización</h1>
          <p className="text-surface-500 text-sm mt-0.5">Administra las reglas por defecto y por tenant</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface-100 rounded-xl w-fit">
        <button
          onClick={() => setTab('tenant')}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            tab === 'tenant' ? 'bg-surface-0 text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          {icons.tenant} <span>Por Tenant</span>
        </button>
        <button
          onClick={() => setTab('defaults')}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            tab === 'defaults' ? 'bg-surface-0 text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          {icons.defaults} <span>Por Defecto</span>
        </button>
      </div>

      {/* Tab: Por Tenant */}
      {tab === 'tenant' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1">
              <Select
                label="Seleccionar Tenant"
                placeholder="Elige un tenant..."
                options={tenantOptions}
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
              />
            </div>
            {selectedTenantId && (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleDeploy} loading={deployMutation.isPending}>
                  {icons.deploy} <span className="ml-1">Desplegar Defaults</span>
                </Button>
                <Button onClick={handleNewRule}>
                  {icons.plus} <span className="ml-1">Nueva</span>
                </Button>
              </div>
            )}
          </div>

          {!selectedTenantId ? (
            <Card>
              <CardContent className="py-16 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center mb-4">
                  <span className="text-surface-400">{icons.tenant}</span>
                </div>
                <p className="text-surface-500">Selecciona un tenant para ver sus reglas</p>
              </CardContent>
            </Card>
          ) : loadingTenantRules ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
          ) : (
            <>
              <FilterBar search={search} setSearch={setSearch} filterCategory={filterCategory} setFilterCategory={setFilterCategory} />
              <GroupedRulesList
                rules={tenantRules ?? []}
                search={search}
                filterCategory={filterCategory}
                onToggle={handleToggle}
                onEdit={(r) => setEditItem({ ...r })}
                onDelete={(r) => setDeleteTarget(r)}
              />
            </>
          )}
        </div>
      )}

      {/* Tab: Por Defecto */}
      {tab === 'defaults' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 flex gap-3 flex-1 mr-3">
              <div className="shrink-0 mt-0.5 text-blue-500">{icons.info}</div>
              <p className="text-xs text-blue-600">Las reglas por defecto se copian a un tenant cuando usas "Desplegar Defaults" en la pestaña Por Tenant. No sobreescriben reglas existentes.</p>
            </div>
            <Button onClick={handleNewRule}>{icons.plus} <span className="ml-1">Nueva</span></Button>
          </div>

          {loadingDefaults ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
          ) : (
            <>
              <FilterBar search={search} setSearch={setSearch} filterCategory={filterCategory} setFilterCategory={setFilterCategory} />
              <GroupedRulesList
                rules={defaultRules ?? []}
                search={search}
                filterCategory={filterCategory}
                onToggle={handleToggle}
                onEdit={(r) => setEditItem({ ...r })}
                onDelete={(r) => setDeleteTarget(r)}
              />
            </>
          )}
        </div>
      )}

      {/* Dialogs */}
      <RuleFormDialog
        open={!!editItem}
        onClose={() => setEditItem(null)}
        editItem={editItem}
        setEditItem={setEditItem}
        isNew={isNew}
        availableNewRules={availableNewRules}
        onSave={handleSave}
        saving={createDefault.isPending || updateDefault.isPending || createForTenant.isPending || updateForTenant.isPending}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Regla</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Eliminar la regla <strong>{getRuleDef(deleteTarget?.key ?? '')?.label ?? deleteTarget?.key}</strong>?
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteDefaultMut.isPending || deleteForTenant.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Vista CLIENT
   ═══════════════════════════════════════════════════════════ */
function ClientView() {
  const { data: rules, isLoading } = useRules();
  const createMutation = useCreateRule();
  const updateMutation = useUpdateRule();
  const deleteMutation = useDeleteRule();

  const [editItem, setEditItem] = useState<Partial<Rule> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Rule | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('__all__');
  const isNew = editItem ? !editItem.id : false;

  const total = rules?.length ?? 0;
  const active = rules?.filter((r) => r.active).length ?? 0;

  const availableNewRules = useMemo(() => {
    const existingKeys = new Set(rules?.map((r) => r.key) ?? []);
    return RULE_CATALOG.filter((r) => !existingKeys.has(r.key));
  }, [rules]);

  async function handleToggle(rule: Rule) {
    try {
      await updateMutation.mutateAsync({ id: rule.id, active: !rule.active } as any);
      toast({ type: 'success', message: `Regla ${!rule.active ? 'activada' : 'desactivada'}` });
    } catch {
      toast({ type: 'error', message: 'Error al actualizar' });
    }
  }

  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        const { id: _i, tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
        await createMutation.mutateAsync(payload as any);
      } else {
        const { tenantId: _t, createdAt: _c, updatedAt: _u, isDefault: _d, ...payload } = editItem as Rule;
        await updateMutation.mutateAsync(payload as any);
      }
      toast({ type: 'success', message: isNew ? 'Regla creada' : 'Regla actualizada' });
      setEditItem(null);
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({ type: 'success', message: 'Regla eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  function handleNewRule() {
    if (availableNewRules.length > 0) {
      const first = availableNewRules[0];
      setEditItem({ key: first.key, value: first.defaultValue, active: true });
    } else {
      setEditItem({ key: '', value: '', active: true });
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Reglas de Automatización</h1>
          <p className="text-surface-500 text-sm mt-0.5">Configura cómo se comporta el bot en cada situación</p>
        </div>
        <Button onClick={handleNewRule}>{icons.plus}<span className="ml-1.5">Nueva Regla</span></Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Total</p>
          <p className="text-2xl font-bold mt-1 text-surface-700">{isLoading ? <Skeleton className="h-7 w-8" /> : total}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Activas</p>
          <p className="text-2xl font-bold mt-1 text-emerald-700">{isLoading ? <Skeleton className="h-7 w-8" /> : active}</p>
        </div>
        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Inactivas</p>
          <p className="text-2xl font-bold mt-1 text-surface-500">{isLoading ? <Skeleton className="h-7 w-8" /> : total - active}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">Disponibles</p>
          <p className="text-2xl font-bold mt-1 text-blue-700">{isLoading ? <Skeleton className="h-7 w-8" /> : availableNewRules.length}</p>
        </div>
      </div>

      {/* Filtros */}
      <FilterBar search={search} setSearch={setSearch} filterCategory={filterCategory} setFilterCategory={setFilterCategory} />

      {/* Lista */}
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
      ) : (
        <GroupedRulesList
          rules={rules ?? []}
          search={search}
          filterCategory={filterCategory}
          onToggle={handleToggle}
          onEdit={(r) => setEditItem({ ...r })}
          onDelete={(r) => setDeleteTarget(r)}
        />
      )}

      {/* Info box */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex gap-3">
          <div className="shrink-0 mt-0.5 text-blue-500">{icons.info}</div>
          <div>
            <p className="text-sm font-medium text-blue-800">Sobre las reglas</p>
            <p className="text-xs text-blue-600 mt-1">
              Las reglas controlan el comportamiento del bot de WhatsApp. Cada regla tiene una clave única y un valor
              que puede ser verdadero/falso o un número. Desactiva una regla para que el bot ignore esa configuración.
            </p>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <RuleFormDialog
        open={!!editItem}
        onClose={() => setEditItem(null)}
        editItem={editItem}
        setEditItem={setEditItem}
        isNew={isNew}
        availableNewRules={availableNewRules}
        onSave={handleSave}
        saving={createMutation.isPending || updateMutation.isPending}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Regla</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Eliminar la regla <strong>{getRuleDef(deleteTarget?.key ?? '')?.label ?? deleteTarget?.key}</strong>?
            El bot dejará de usar esta configuración.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>Eliminar</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Componente principal — despacha por rol
   ═══════════════════════════════════════════════════════════ */
export default function RulesPage() {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? <AdminView /> : <ClientView />;
}
