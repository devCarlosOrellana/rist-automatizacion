'use client';

import { useState } from 'react';
import { useAiConfigs, useCreateAiConfig, useUpdateAiConfig, useDeleteAiConfig, useTestAiConfig } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import type { AiConfig } from '@/types';

/* ═══════════════════════════════════════════════════════════
   Constantes de proveedores y modelos
   ═══════════════════════════════════════════════════════════ */

const PROVIDERS = [
  { value: 'groq', label: 'Groq', hint: 'LLaMA ultra-rápido' },
  { value: 'cerebras', label: 'Cerebras', hint: 'Inferencia rápida' },
  { value: 'gemini', label: 'Google Gemini', hint: 'Gemini Pro/Flash' },
  { value: 'openrouter', label: 'OpenRouter', hint: 'Multi-modelo (gratis)' },
];

const PROVIDER_MODELS: Record<string, { value: string; label: string }[]> = {
  groq: [
    { value: 'llama-3.3-70b-versatile', label: 'LLaMA 3.3 70B (recomendado)' },
    { value: 'llama-3.1-8b-instant', label: 'LLaMA 3.1 8B (rápido)' },
    { value: 'llama3-70b-8192', label: 'LLaMA 3 70B' },
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
  ],
  cerebras: [
    { value: 'llama3.3-70b', label: 'LLaMA 3.3 70B' },
    { value: 'llama3.1-8b', label: 'LLaMA 3.1 8B' },
  ],
  gemini: [
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (recomendado)' },
    { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (estable)' },
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },
  ],
  openrouter: [
    { value: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'NVIDIA Nemotron 3 Ultra 550B (gratis)' },
    { value: 'nvidia/nemotron-3.5-super-vl:free', label: 'NVIDIA Nemotron 3.5 Super VL (gratis)' },
    { value: 'baidu/ernie-5.5-flash-preview:free', label: 'Baidu ERNIE 5.5 Flash (gratis)' },
    { value: 'recursive/flint-v1.1:free', label: 'Recursive Flint 1.1 (gratis)' },
  ],
};

const PROVIDER_ICONS: Record<string, string> = {
  groq: 'M13 2L3 14h9l-1 8 10-12h-9l1-8',
  cerebras: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20|M12 6v6l4 2',
  gemini: 'M12 2L2 7l10 5 10-5-10-5|M2 17l10 5 10-5|M2 12l10 5 10-5',
  openrouter: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2|M8 12l3 3 5-5',
};

const DEFAULT_SYSTEM_PROMPT = `Eres un asistente de ventas amable y profesional. Tu objetivo es ayudar a los clientes a encontrar el producto ideal siguiendo el Método RIST:

1. **Recepción**: Saluda cordialmente y preséntate
2. **Investigación**: Pregunta qué necesita, para qué lo usará y en qué ciudad está
3. **Solución**: Presenta el producto ideal con sus beneficios y precio
4. **Transferencia**: Agenda una cita o cierra la venta

Reglas importantes:
- Siempre responde en español
- Sé breve y directo (máximo 2-3 párrafos)
- No inventes precios ni promociones
- Si no sabes algo, dile al cliente que un asesor le contactará
- Usa emojis con moderación`;

/* ═══════════════════════════════════════════════════════════
   Página — Solo vista admin (cadena global de IAs)
   ═══════════════════════════════════════════════════════════ */

export default function AiConfigPage() {
  const { data: configs, isLoading } = useAiConfigs();
  const createMutation = useCreateAiConfig();
  const updateMutation = useUpdateAiConfig();
  const deleteMutation = useDeleteAiConfig();
  const testMutation = useTestAiConfig();

  const [editItem, setEditItem] = useState<Partial<AiConfig> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AiConfig | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [testMessage, setTestMessage] = useState('Hola, busco un triciclo eléctrico para mi negocio en Cuenca');
  const isNew = editItem && !editItem.id;

  const activeCount = configs?.filter((c) => c.active).length ?? 0;

  function openNew() {
    setShowApiKey(false);
    setTestResult(null);
    setEditItem({
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      apiKey: '',
      priority: (configs?.length ?? 0),
      active: true,
      maxTokens: 500,
      temperature: 0.7,
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
    });
  }

  function openEdit(c: AiConfig) {
    setShowApiKey(false);
    setTestResult(null);
    setEditItem({ ...c });
  }

  async function handleSave() {
    if (!editItem) return;
    if (!editItem.apiKey && isNew) {
      toast({ type: 'error', message: 'API Key es requerida' });
      return;
    }
    try {
      if (isNew) {
        const { tenantId: _t, id: _i, ...createPayload } = editItem;
        await createMutation.mutateAsync(createPayload as any);
        toast({ type: 'success', message: 'Proveedor de IA agregado' });
      } else {
        const { tenantId, createdAt, updatedAt, ...payload } = editItem as any;
        if (!payload.apiKey) delete payload.apiKey;
        await updateMutation.mutateAsync(payload as any);
        toast({ type: 'success', message: 'Configuración actualizada' });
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
      toast({ type: 'success', message: 'Proveedor eliminado' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  async function handleToggleActive(c: AiConfig) {
    try {
      await updateMutation.mutateAsync({ id: c.id, active: !c.active } as any);
      toast({ type: 'success', message: c.active ? 'Desactivado' : 'Activado' });
    } catch {
      toast({ type: 'error', message: 'Error al cambiar estado' });
    }
  }

  const providerLabel = (p: string) => PROVIDERS.find((x) => x.value === p)?.label ?? p;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Configuración IA</h1>
          <p className="text-surface-500 text-sm mt-0.5">Cadena global de modelos — todos los tenants comparten esta configuración</p>
        </div>
        <Button onClick={openNew}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mr-1.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Agregar Proveedor
        </Button>
      </div>

      {/* Info card */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800 p-4">
        <div className="flex gap-3">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
            <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
          </svg>
          <div className="text-sm text-blue-800 dark:text-blue-200">
            <p className="font-medium mb-1">Cadena de IAs con fallback automático</p>
            <p className="text-blue-600 dark:text-blue-300 text-xs">
              Los proveedores se intentan en orden de prioridad (0 = primero). Si uno falla, el siguiente
              toma su lugar automáticamente. {activeCount > 0 ? `${activeCount} proveedor${activeCount > 1 ? 'es' : ''} activo${activeCount > 1 ? 's' : ''}.` : 'Agrega al menos un proveedor.'}
              {' '}Esta configuración es global — cada tenant aporta su contexto (reglas, plantillas, productos) pero usa la misma cadena de IAs.
            </p>
          </div>
        </div>
      </div>

      {/* Provider cards */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5 h-28 animate-pulse" />
          ))}
        </div>
      ) : !configs?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-12 h-12 text-surface-300 mx-auto mb-3">
              <path d="M12 2a4 4 0 0 0-4 4v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2V6a4 4 0 0 0-4-4z" />
              <circle cx="12" cy="15" r="2" />
            </svg>
            <p className="text-surface-400 mb-1">No hay proveedores de IA configurados</p>
            <p className="text-xs text-surface-400">Agrega un proveedor para habilitar respuestas automáticas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {configs.map((c) => (
            <div
              key={c.id}
              className={`rounded-xl border bg-surface-0 p-5 transition-all ${
                c.active ? 'border-surface-200 hover:border-surface-300 hover:shadow-sm' : 'border-dashed border-surface-200 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    c.active ? 'bg-brand-50 dark:bg-brand-950' : 'bg-surface-100'
                  }`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${c.active ? 'text-brand-600 dark:text-brand-400' : 'text-surface-400'}`}>
                      {(PROVIDER_ICONS[c.provider] || PROVIDER_ICONS.groq).split('|').map((d, i) => <path key={i} d={d} />)}
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-surface-900">{providerLabel(c.provider)}</h3>
                      <Badge variant={c.active ? 'success' : 'muted'} dot className="text-2xs">
                        {c.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium bg-surface-100 text-surface-500">
                        P{c.priority}
                      </span>
                    </div>
                    <p className="text-sm text-surface-500 mt-0.5">{c.model || 'Modelo por defecto'}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-surface-400">
                      {c.maxTokens && <span>{c.maxTokens} tokens</span>}
                      {c.temperature !== undefined && c.temperature !== null && <span>Temp: {c.temperature}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Switch checked={c.active} onChange={() => handleToggleActive(c)} aria-label="Toggle activo" />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setTestResult(null);
                      testMutation.mutate({ id: c.id, message: testMessage }, {
                        onSuccess: (data) => setTestResult(data),
                      });
                    }}
                    disabled={testMutation.isPending}
                    aria-label="Probar"
                    title="Probar conexión"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`w-4 h-4 text-emerald-500 ${testMutation.isPending ? 'animate-spin' : ''}`}>
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(c)} aria-label="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)} aria-label="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 text-red-500">
                      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </Button>
                </div>
              </div>
              {c.systemPrompt && (
                <div className="mt-3 p-3 rounded-lg bg-surface-50 dark:bg-surface-800">
                  <p className="text-2xs font-medium text-surface-400 mb-1">System Prompt</p>
                  <p className="text-xs text-surface-600 dark:text-surface-300 font-mono line-clamp-2">{c.systemPrompt}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Test Panel */}
      {(testResult || testMutation.isPending) && (
        <div className={`rounded-xl border p-4 ${
          testMutation.isPending
            ? 'border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800'
            : testResult?.success
              ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-800'
              : 'border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-semibold ${
              testMutation.isPending
                ? 'text-blue-800 dark:text-blue-200'
                : testResult?.success
                  ? 'text-emerald-800 dark:text-emerald-200'
                  : 'text-red-800 dark:text-red-200'
            }`}>
              {testMutation.isPending
                ? '⏳ Probando conexión...'
                : testResult?.success
                  ? '✅ Conexión exitosa'
                  : '❌ Error de conexión'
              }
            </h3>
            {testResult && !testMutation.isPending && (
              <button onClick={() => setTestResult(null)} className="text-surface-400 hover:text-surface-600">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          {testResult && !testMutation.isPending && (
            <div className="space-y-2">
              <div className="flex items-center gap-4 text-xs text-surface-500">
                <span>Proveedor: <strong>{testResult.provider}</strong></span>
                <span>Modelo: <strong>{testResult.model}</strong></span>
                {testResult.latencyMs > 0 && <span>Latencia: <strong>{testResult.latencyMs}ms</strong></span>}
                {testResult.tokensUsed > 0 && <span>Tokens: <strong>{testResult.tokensUsed}</strong></span>}
              </div>

              {testResult.success ? (
                <div className="mt-2 space-y-2">
                  <div className="p-3 rounded-lg bg-white dark:bg-surface-900 border border-surface-200">
                    <p className="text-2xs font-medium text-surface-400 mb-1">Tu mensaje de prueba:</p>
                    <p className="text-sm text-surface-600">{testMessage}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-surface-900 border border-emerald-200">
                    <p className="text-2xs font-medium text-emerald-500 mb-1">Respuesta de la IA:</p>
                    <p className="text-sm text-surface-800 dark:text-surface-200 whitespace-pre-wrap">{testResult.response}</p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-white dark:bg-surface-900 border border-red-200">
                  <p className="text-2xs font-medium text-red-500 mb-1">Error:</p>
                  <p className="text-sm text-red-700 dark:text-red-300 font-mono break-all">{testResult.error}</p>
                </div>
              )}

              {/* Quick test input */}
              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Escribe otro mensaje de prueba..."
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-surface-200 bg-white dark:bg-surface-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit/Create Dialog */}
      <Dialog open={!!editItem} onClose={() => setEditItem(null)} size="lg">
        <DialogHeader onClose={() => setEditItem(null)}>
          <DialogTitle>{isNew ? 'Agregar Proveedor de IA' : 'Editar Configuración'}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Proveedor y modelo</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Proveedor"
                  options={PROVIDERS.map((p) => ({ value: p.value, label: `${p.label} — ${p.hint}` }))}
                  value={editItem?.provider ?? 'groq'}
                  onChange={(e) => {
                    const prov = e.target.value;
                    const models = PROVIDER_MODELS[prov];
                    setEditItem((p) => p ? { ...p, provider: prov, model: models?.[0]?.value ?? '' } : p);
                  }}
                />
                <Select
                  label="Modelo"
                  options={[
                    ...(PROVIDER_MODELS[editItem?.provider ?? 'groq'] ?? []),
                    { value: '__custom', label: '— Escribir manualmente —' },
                  ]}
                  value={
                    PROVIDER_MODELS[editItem?.provider ?? 'groq']?.find((m) => m.value === editItem?.model)
                      ? editItem?.model ?? ''
                      : '__custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom') {
                      setEditItem((p) => p ? { ...p, model: e.target.value } : p);
                    }
                  }}
                />
              </div>
              {!PROVIDER_MODELS[editItem?.provider ?? 'groq']?.find((m) => m.value === editItem?.model) && (
                <div className="mt-3">
                  <Input
                    label="Modelo personalizado"
                    value={editItem?.model ?? ''}
                    onChange={(e) => setEditItem((p) => p ? { ...p, model: e.target.value } : p)}
                    placeholder="nombre-del-modelo"
                  />
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Autenticación</h3>
              <div className="relative">
                <Input
                  label={isNew ? 'API Key *' : 'API Key (vacío = mantener actual)'}
                  type={showApiKey ? 'text' : 'password'}
                  value={editItem?.apiKey ?? ''}
                  onChange={(e) => setEditItem((p) => p ? { ...p, apiKey: e.target.value } : p)}
                  placeholder={isNew ? 'sk-...' : '••••••••••••'}
                />
                <button
                  type="button"
                  className="absolute right-3 top-8 text-surface-400 hover:text-surface-600 transition-colors"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                    {showApiKey ? (
                      <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></>
                    ) : (
                      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>
                    )}
                  </svg>
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Parámetros de generación</h3>
              <div className="grid grid-cols-3 gap-4">
                <Input label="Prioridad" type="number" min={0} value={editItem?.priority ?? 0} onChange={(e) => setEditItem((p) => p ? { ...p, priority: parseInt(e.target.value) || 0 } : p)} />
                <Input label="Max Tokens" type="number" min={50} max={4096} value={editItem?.maxTokens ?? 500} onChange={(e) => setEditItem((p) => p ? { ...p, maxTokens: parseInt(e.target.value) || 500 } : p)} />
                <Input label="Temperatura" type="number" step="0.1" min={0} max={2} value={editItem?.temperature ?? 0.7} onChange={(e) => setEditItem((p) => p ? { ...p, temperature: parseFloat(e.target.value) || 0.7 } : p)} />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">System Prompt</h3>
              <Textarea
                label="Instrucciones para el asistente"
                rows={6}
                value={editItem?.systemPrompt ?? ''}
                onChange={(e) => setEditItem((p) => p ? { ...p, systemPrompt: e.target.value } : p)}
                placeholder="Eres un asistente de ventas amable..."
              />
              <p className="text-xs text-surface-400 mt-1.5">
                Este prompt se usa como instrucciones base para la IA en todas las conversaciones.
              </p>
            </div>

            <Switch checked={editItem?.active ?? true} onChange={(v) => setEditItem((p) => p ? { ...p, active: v } : p)} label="Proveedor activo en la cadena" />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setEditItem(null)}>Cancelar</Button>
          <Button onClick={handleSave} loading={createMutation.isPending || updateMutation.isPending}>
            {isNew ? 'Agregar Proveedor' : 'Guardar Cambios'}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Configuración</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Eliminar la configuración de <strong>{providerLabel(deleteTarget?.provider ?? '')}</strong>?
            {configs && configs.filter((c) => c.active).length <= 1 && deleteTarget?.active && (
              <span className="block mt-2 text-orange-600 text-xs font-medium">
                ⚠ Este es tu único proveedor activo. Sin él, no habrá respuestas automáticas.
              </span>
            )}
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
