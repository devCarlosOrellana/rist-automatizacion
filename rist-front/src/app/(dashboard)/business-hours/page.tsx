'use client';

import { useBusinessHours, useUpdateBusinessHours } from '@/hooks/use-api';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DAY_LABELS } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { BusinessHours } from '@/types';

export default function BusinessHoursPage() {
  const { data: hours, isLoading } = useBusinessHours();
  const updateMutation = useUpdateBusinessHours();

  async function handleChange(item: BusinessHours, field: 'openTime' | 'closeTime', value: string) {
    try {
      await updateMutation.mutateAsync({ id: item.id, [field]: value } as any);
      toast({ type: 'success', message: 'Horario actualizado' });
    } catch {
      toast({ type: 'error', message: 'Error al actualizar' });
    }
  }

  // Group by location
  const grouped = hours?.reduce((acc, h) => {
    if (!acc[h.location]) acc[h.location] = [];
    acc[h.location].push(h);
    return acc;
  }, {} as Record<string, BusinessHours[]>) ?? {};

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-surface-900 font-heading">Horarios de Atención</h1>
        <p className="text-surface-500 text-sm mt-0.5">Define cuándo está activa la automatización</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-surface-200 bg-surface-0 p-5 h-32 animate-pulse" />
          ))}
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-surface-400">
            No hay horarios configurados. Se configuran desde el backend.
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([location, items]) => (
          <Card key={location}>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-brand-600">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                </svg>
                <h3 className="font-semibold text-surface-900">{location}</h3>
              </div>
              <div className="space-y-3">
                {items
                  .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
                  .map((h) => (
                    <div key={h.id} className="flex items-center gap-4 py-2">
                      <span className="w-24 text-sm font-medium text-surface-700">
                        {DAY_LABELS[h.dayOfWeek] ?? `Día ${h.dayOfWeek}`}
                      </span>
                      <Input
                        type="time"
                        value={h.openTime}
                        onChange={(e) => handleChange(h, 'openTime', e.target.value)}
                        className="w-32"
                      />
                      <span className="text-surface-400 text-sm">a</span>
                      <Input
                        type="time"
                        value={h.closeTime}
                        onChange={(e) => handleChange(h, 'closeTime', e.target.value)}
                        className="w-32"
                      />
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
