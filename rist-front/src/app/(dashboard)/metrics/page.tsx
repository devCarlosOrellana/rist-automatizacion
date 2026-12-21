'use client';

import { useDailyMetrics } from '@/hooks/use-api';
import { Card, CardContent } from '@/components/ui/card';
import { StatsSkeleton } from '@/components/ui/skeleton';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

export default function MetricsPage() {
  const { data: metrics, isLoading } = useDailyMetrics();

  if (isLoading) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-surface-900 font-heading">Métricas</h1>
        <StatsSkeleton count={4} />
      </div>
    );
  }

  const totals = metrics?.reduce(
    (acc, m) => ({
      nuevo: acc.nuevo + m.nuevo,
      respondido: acc.respondido + m.respondido,
      caliente: acc.caliente + m.caliente,
      cita: acc.cita + m.cita,
    }),
    { nuevo: 0, respondido: 0, caliente: 0, cita: 0 }
  ) ?? { nuevo: 0, respondido: 0, caliente: 0, cita: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-surface-900 font-heading">Métricas</h1>
        <p className="text-surface-500 text-sm mt-0.5">Rendimiento de tu automatización</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Nuevos', value: totals.nuevo, color: 'text-blue-600' },
          { label: 'Respondidos', value: totals.respondido, color: 'text-emerald-600' },
          { label: 'Calientes', value: totals.caliente, color: 'text-orange-600' },
          { label: 'Citas', value: totals.cita, color: 'text-purple-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-surface-200 bg-surface-0 p-5">
            <p className="text-xs font-medium text-surface-500 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            <p className="text-xs text-surface-400 mt-1">Total del período</p>
          </div>
        ))}
      </div>

      {/* Area chart */}
      <div className="rounded-xl border border-surface-200 bg-surface-0 p-5">
        <h3 className="text-sm font-semibold text-surface-900 mb-4">Tendencia Diaria</h3>
        {metrics && metrics.length > 0 ? (
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <defs>
                  <linearGradient id="gNew" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gResp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-100)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface-0)', border: '1px solid var(--surface-200)', borderRadius: '12px', fontSize: '13px' }} />
                <Legend />
                <Area type="monotone" dataKey="nuevo" name="Nuevos" stroke="#2563eb" fill="url(#gNew)" strokeWidth={2} />
                <Area type="monotone" dataKey="respondido" name="Respondidos" stroke="#10b981" fill="url(#gResp)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[320px] flex items-center justify-center text-surface-400 text-sm">Sin datos de métricas</div>
        )}
      </div>

      {/* Bar chart */}
      <div className="rounded-xl border border-surface-200 bg-surface-0 p-5">
        <h3 className="text-sm font-semibold text-surface-900 mb-4">Eventos por Día</h3>
        {metrics && metrics.length > 0 ? (
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-100)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--surface-300)" />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface-0)', border: '1px solid var(--surface-200)', borderRadius: '12px', fontSize: '13px' }} />
                <Legend />
                <Bar dataKey="caliente" name="Calientes" fill="#f97316" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cita" name="Citas" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="levanta" name="Levantas" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[320px] flex items-center justify-center text-surface-400 text-sm">Sin datos</div>
        )}
      </div>
    </div>
  );
}
