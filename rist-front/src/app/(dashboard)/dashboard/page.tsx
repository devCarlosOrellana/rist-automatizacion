'use client';

import { useAuth } from '@/providers/auth-provider';
import { useContactStats, useContacts, useAppointments, useDailyMetrics } from '@/hooks/use-api';
import { StatCard } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatsSkeleton } from '@/components/ui/skeleton';
import { STATUS_CONFIG, STEP_LABELS, timeAgo, cn } from '@/lib/utils';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isLoading: statsLoading } = useContactStats();
  const { data: contacts } = useContacts();
  const { data: appointments } = useAppointments();
  const { data: dailyMetrics } = useDailyMetrics();

  const recentContacts = contacts?.slice(0, 6) ?? [];
  const upcomingAppointments = appointments
    ?.filter((a) => a.status === 'scheduled' || a.status === 'confirmed')
    .slice(0, 5) ?? [];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900 font-heading">
          Hola, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-surface-500 mt-0.5">
          Resumen de tu actividad de ventas
        </p>
      </div>

      {/* Stats row */}
      {statsLoading ? (
        <StatsSkeleton count={5} />
      ) : stats ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard
            title="Total Contactos"
            value={stats.total}
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
          />
          <StatCard
            title="Nuevos"
            value={stats.nuevo}
            description="Sin atender"
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-blue-500">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            }
          />
          <StatCard
            title="Atendiendo"
            value={stats.attending}
            description="En proceso"
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-amber-500">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            }
          />
          <StatCard
            title="Calientes"
            value={stats.hot}
            description="Listos para cerrar"
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-orange-500">
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10" /><path d="M19.4 2l-7.4 7.4" /><path d="M22 2l-10 10" />
              </svg>
            }
          />
          <StatCard
            title="Cerrados"
            value={stats.closed}
            description="Ventas cerradas"
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-emerald-500">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            }
          />
        </div>
      ) : null}

      {/* Charts + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 rounded-xl border border-surface-200 bg-surface-0 p-5">
          <h3 className="text-sm font-semibold text-surface-900 mb-4">Actividad Diaria</h3>
          {dailyMetrics && dailyMetrics.length > 0 ? (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyMetrics}>
                  <defs>
                    <linearGradient id="gNuevo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gCerrado" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-100)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-0)',
                      border: '1px solid var(--surface-200)',
                      borderRadius: '12px',
                      fontSize: '13px',
                    }}
                  />
                  <Area type="monotone" dataKey="nuevo" stroke="#2563eb" fill="url(#gNuevo)" strokeWidth={2} />
                  <Area type="monotone" dataKey="contesto" stroke="#10b981" fill="url(#gCerrado)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-surface-400 text-sm">
              Sin datos de métricas aún
            </div>
          )}
        </div>

        {/* Upcoming appointments */}
        <div className="rounded-xl border border-surface-200 bg-surface-0 p-5">
          <h3 className="text-sm font-semibold text-surface-900 mb-4">Próximas Citas</h3>
          {upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950 flex items-center justify-center flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 text-brand-600">
                      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-surface-900 truncate">{apt.contactName}</p>
                    <p className="text-xs text-surface-500 mt-0.5">
                      {new Date(apt.date).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <Badge variant={apt.status === 'confirmed' ? 'success' : 'info'} className="text-2xs">
                    {apt.status === 'confirmed' ? 'Confirmada' : 'Pendiente'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-surface-400 text-center py-8">Sin citas pendientes</p>
          )}
        </div>
      </div>

      {/* Recent contacts table */}
      <div className="rounded-xl border border-surface-200 bg-surface-0 p-5">
        <h3 className="text-sm font-semibold text-surface-900 mb-4">Contactos Recientes</h3>
        {recentContacts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-100 text-left">
                  <th className="pb-3 font-medium text-surface-500">Nombre</th>
                  <th className="pb-3 font-medium text-surface-500 hidden sm:table-cell">Ciudad</th>
                  <th className="pb-3 font-medium text-surface-500">Estado</th>
                  <th className="pb-3 font-medium text-surface-500 hidden md:table-cell">Paso</th>
                  <th className="pb-3 font-medium text-surface-500 hidden lg:table-cell">Último msg</th>
                </tr>
              </thead>
              <tbody>
                {recentContacts.map((c) => (
                  <tr key={c.id} className="border-b border-surface-50 hover:bg-surface-50/50 transition-colors">
                    <td className="py-3 font-medium text-surface-900">{c.name}</td>
                    <td className="py-3 text-surface-500 hidden sm:table-cell">{c.city || '—'}</td>
                    <td className="py-3">
                      <Badge
                        variant={
                          c.status === 'closed' ? 'success'
                            : c.status === 'hot' ? 'warning'
                            : c.status === 'dead' ? 'muted'
                            : 'info'
                        }
                        dot
                      >
                        {STATUS_CONFIG[c.status]?.label ?? c.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-surface-500 hidden md:table-cell">
                      {c.step ? STEP_LABELS[c.step] ?? c.step : '—'}
                    </td>
                    <td className="py-3 text-surface-400 text-xs hidden lg:table-cell">
                      {c.lastIncoming ? timeAgo(c.lastIncoming) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-surface-400 text-center py-8">Sin contactos aún</p>
        )}
      </div>
    </div>
  );
}
