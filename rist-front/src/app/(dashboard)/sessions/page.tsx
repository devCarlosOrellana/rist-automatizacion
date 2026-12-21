'use client';

import { useState } from 'react';
import {
  useSessions, useCreateSession, useUpdateSession,
  useDeleteSession, usePingSession,
} from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { timeAgo } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { WhatsAppSession } from '@/types';

/* ═══════════════════════════════════════════════════════════
   Iconos SVG
   ═══════════════════════════════════════════════════════════ */
const icons = {
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  signal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M21 2v6h-6M3 12a9 9 0 0115-6.7L21 8M3 22v-6h6M21 12a9 9 0 01-15 6.7L3 16" />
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
  phone: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.362 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0122 16.92z" />
    </svg>
  ),
  wifi: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M5 12.55a11 11 0 0114.08 0M1.42 9a16 16 0 0121.16 0M8.53 16.11a6 6 0 016.95 0M12 20h.01" />
    </svg>
  ),
  wifiOff: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39" />
      <path d="M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88" />
      <path d="M8.53 16.11a6 6 0 016.95 0M12 20h.01" />
    </svg>
  ),
};

/* ═══════════════════════════════════════════════════════════
   Constantes
   ═══════════════════════════════════════════════════════════ */
const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'muted'; icon: React.ReactNode }> = {
  connected: { label: 'Conectado', variant: 'success', icon: icons.wifi },
  qr_pending: { label: 'Esperando QR', variant: 'warning', icon: icons.signal },
  disconnected: { label: 'Desconectado', variant: 'danger', icon: icons.wifiOff },
};

const typeLabels: Record<string, string> = {
  extension: 'Extensión (Tampermonkey)',
  cloud: 'API Cloud',
};

const emptySession: Partial<WhatsAppSession> = {
  type: 'extension',
  status: 'disconnected',
  phone: '',
};

/* ═══════════════════════════════════════════════════════════
   Componente principal
   ═══════════════════════════════════════════════════════════ */
export default function SessionsPage() {
  const { data: sessions, isLoading } = useSessions();
  const createMutation = useCreateSession();
  const updateMutation = useUpdateSession();
  const deleteMutation = useDeleteSession();
  const pingMutation = usePingSession();

  const [editItem, setEditItem] = useState<Partial<WhatsAppSession> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WhatsAppSession | null>(null);
  const isNew = editItem ? !editItem.id : false;

  /* ─── Stats ─────────────────────────────────────────── */
  const total = sessions?.length ?? 0;
  const connected = sessions?.filter((s) => s.status === 'connected').length ?? 0;
  const disconnected = sessions?.filter((s) => s.status === 'disconnected').length ?? 0;
  const pending = sessions?.filter((s) => s.status === 'qr_pending').length ?? 0;

  /* ─── Handlers ──────────────────────────────────────── */
  async function handleSave() {
    if (!editItem) return;
    try {
      if (isNew) {
        const { tenantId: _t, id: _i, createdAt: _c, updatedAt: _u, ...createPayload } = editItem as WhatsAppSession;
        await createMutation.mutateAsync(createPayload as any);
        toast({ type: 'success', message: 'Sesión registrada' });
      } else {
        const { tenantId: _t, createdAt: _c, updatedAt: _u, lastPing: _lp, ...payload } = editItem as WhatsAppSession;
        await updateMutation.mutateAsync(payload as any);
        toast({ type: 'success', message: 'Sesión actualizada' });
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
      toast({ type: 'success', message: 'Sesión eliminada' });
      setDeleteTarget(null);
    } catch {
      toast({ type: 'error', message: 'Error al eliminar' });
    }
  }

  async function handlePing(id: string) {
    try {
      await pingMutation.mutateAsync(id);
      toast({ type: 'success', message: 'Ping enviado — sesión marcada como conectada' });
    } catch {
      toast({ type: 'error', message: 'Error al hacer ping' });
    }
  }

  return (
    <div className="space-y-5">
      {/* ─── Header ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">Sesiones WhatsApp</h1>
          <p className="text-surface-500 text-sm mt-0.5">Monitoreo y registro de conexiones</p>
        </div>
        <Button onClick={() => setEditItem({ ...emptySession })}>
          {icons.plus}
          <span className="ml-1.5">Registrar Sesión</span>
        </Button>
      </div>

      {/* ─── Stats Cards ─────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: total, color: 'text-surface-700', bg: 'bg-surface-50' },
          { label: 'Conectadas', value: connected, color: 'text-emerald-700', bg: 'bg-emerald-50' },
          { label: 'Desconectadas', value: disconnected, color: 'text-red-700', bg: 'bg-red-50' },
          { label: 'Esperando QR', value: pending, color: 'text-amber-700', bg: 'bg-amber-50' },
        ].map((stat) => (
          <div key={stat.label} className={`rounded-xl border border-surface-200 ${stat.bg} p-4`}>
            <p className="text-xs text-surface-500 uppercase tracking-wider font-medium">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color}`}>
              {isLoading ? <Skeleton className="h-7 w-8" /> : stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* ─── Sessions List ───────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5">
              <Skeleton className="h-5 w-48 mb-3" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      ) : total === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center mb-4">
              {icons.wifiOff}
            </div>
            <p className="text-surface-500 mb-1">No hay sesiones registradas</p>
            <p className="text-surface-400 text-sm">
              Registra tu primera sesión para conectar WhatsApp Web con la extensión.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions!.map((s) => {
            const cfg = statusConfig[s.status] ?? statusConfig.disconnected;
            return (
              <div
                key={s.id}
                className="rounded-xl border border-surface-200 bg-surface-0 p-5 hover:shadow-md hover:border-surface-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Info principal */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`mt-0.5 p-2 rounded-lg ${
                      s.status === 'connected'
                        ? 'bg-emerald-50 text-emerald-600'
                        : s.status === 'qr_pending'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-red-50 text-red-500'
                    }`}>
                      {cfg.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-surface-900">
                          {s.phone ? `+${s.phone.replace(/^(\d{2,3})(\d+)/, '$1 $2')}` : 'Sin número'}
                        </span>
                        <Badge variant={cfg.variant} dot>{cfg.label}</Badge>
                        <Badge variant="muted">{typeLabels[s.type] ?? s.type}</Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-400">
                        {s.lastPing && (
                          <span>Último ping: <span className="text-surface-600">{timeAgo(s.lastPing)}</span></span>
                        )}
                        {s.ipAddress && (
                          <span>IP: <span className="font-mono text-surface-600">{s.ipAddress}</span></span>
                        )}
                        {s.userAgent && (
                          <span className="hidden md:inline truncate max-w-[300px]">
                            UA: <span className="text-surface-600">{s.userAgent}</span>
                          </span>
                        )}
                        <span>Creada: <span className="text-surface-600">{timeAgo(s.createdAt)}</span></span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handlePing(s.id)}
                      disabled={pingMutation.isPending}
                      className="p-2 rounded-lg text-surface-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-50"
                      title="Ping (marcar conectada)"
                    >
                      {icons.refresh}
                    </button>
                    <button
                      onClick={() => setEditItem({ ...s })}
                      className="p-2 rounded-lg text-surface-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                      title="Editar"
                    >
                      {icons.edit}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="p-2 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Eliminar"
                    >
                      {icons.trash}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Info Fase 4 ─────────────────────────────── */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex gap-3">
          <div className="shrink-0 mt-0.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-blue-500">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-blue-800">Conexión automática en Fase 4</p>
            <p className="text-xs text-blue-600 mt-1">
              Actualmente el registro es manual. En la Fase 4 con la extensión Tampermonkey,
              las sesiones se crearán automáticamente al escanear el QR de WhatsApp Web y se
              mantendrán sincronizadas con pings en tiempo real.
            </p>
          </div>
        </div>
      </div>

      {/* ═══ Dialog: Crear / Editar ═══════════════════ */}
      <Dialog open={!!editItem} onClose={() => setEditItem(null)} size="md">
        <DialogHeader onClose={() => setEditItem(null)}>
          <DialogTitle>{isNew ? 'Registrar Sesión' : 'Editar Sesión'}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {editItem && (
            <div className="space-y-4">
              {/* Tipo */}
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Tipo de conexión</label>
                <select
                  value={editItem.type ?? 'extension'}
                  onChange={(e) => setEditItem({ ...editItem, type: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 bg-surface-0 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                >
                  <option value="extension">Extensión (Tampermonkey)</option>
                  <option value="cloud">API Cloud</option>
                </select>
              </div>

              {/* Teléfono */}
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Número de teléfono</label>
                <Input
                  placeholder="593999999999 (sin + ni espacios)"
                  value={editItem.phone ?? ''}
                  onChange={(e) => setEditItem({ ...editItem, phone: e.target.value.replace(/\D/g, '') })}
                />
                <p className="text-xs text-surface-400 mt-1">Código de país + número, ej: 593999123456</p>
              </div>

              {/* Estado */}
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Estado</label>
                <select
                  value={editItem.status ?? 'disconnected'}
                  onChange={(e) => setEditItem({ ...editItem, status: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 bg-surface-0 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                >
                  <option value="disconnected">Desconectado</option>
                  <option value="qr_pending">Esperando QR</option>
                  <option value="connected">Conectado</option>
                </select>
              </div>

              {/* IP (solo editar) */}
              {!isNew && (
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1.5">Dirección IP (opcional)</label>
                  <Input
                    placeholder="192.168.1.100"
                    value={editItem.ipAddress ?? ''}
                    onChange={(e) => setEditItem({ ...editItem, ipAddress: e.target.value })}
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setEditItem(null)}>Cancelar</Button>
          <Button
            onClick={handleSave}
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {isNew ? 'Registrar' : 'Guardar'}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* ═══ Dialog: Confirmar Eliminación ════════════ */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} size="sm">
        <DialogHeader onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Eliminar Sesión</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-surface-600">
            ¿Estás seguro de eliminar la sesión
            {deleteTarget?.phone ? ` (+${deleteTarget.phone})` : ''}?
            Esta acción no se puede deshacer.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleteMutation.isPending}>
            Eliminar
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
