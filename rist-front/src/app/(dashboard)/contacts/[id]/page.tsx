'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useContact, useCreateContact, useUpdateContact, useProducts } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { STATUS_CONFIG, STEP_LABELS, timeAgo } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  phone: z.string().optional(),
  city: z.string().optional(),
  product: z.string().optional(),
  adProduct: z.string().optional(),
  status: z.string(),
  step: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';

  const { data: contact, isLoading } = useContact(isNew ? undefined : id);
  const { data: products } = useProducts();
  const createMutation = useCreateContact();
  const updateMutation = useUpdateContact();

  const productOptions = [
    { value: '', label: 'Sin producto' },
    ...(products?.map((p) => ({ value: p.name, label: p.name })) ?? []),
  ];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      phone: '',
      city: '',
      product: '',
      adProduct: '',
      status: 'new',
      step: 'greeting',
      source: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (contact) {
      reset({
        name: contact.name,
        phone: contact.phone || '',
        city: contact.city || '',
        product: contact.product || '',
        adProduct: contact.adProduct || '',
        status: contact.status,
        step: contact.step || 'greeting',
        source: contact.source || '',
        notes: contact.notes || '',
      });
    }
  }, [contact, reset]);

  async function onSubmit(data: FormData) {
    try {
      if (isNew) {
        await createMutation.mutateAsync(data as any);
        toast({ type: 'success', message: 'Contacto creado exitosamente' });
      } else {
        await updateMutation.mutateAsync({ id, ...data } as any);
        toast({ type: 'success', message: 'Contacto actualizado' });
      }
      router.push('/contacts');
    } catch {
      toast({ type: 'error', message: 'Error al guardar el contacto' });
    }
  }

  if (!isNew && isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-100 text-surface-500 transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">
            {isNew ? 'Nuevo Contacto' : `Editar: ${contact?.name}`}
          </h1>
          {!isNew && contact && (
            <p className="text-sm text-surface-500 mt-0.5">
              Creado {timeAgo(contact.createdAt)} · Actualizado {timeAgo(contact.updatedAt)}
            </p>
          )}
        </div>
      </div>

      {/* Quick info badges for existing contacts */}
      {!isNew && contact && (
        <div className="flex flex-wrap gap-2">
          <Badge
            variant={
              contact.status === 'closed' ? 'success'
                : contact.status === 'hot' ? 'warning'
                  : contact.status === 'dead' ? 'muted'
                    : contact.status === 'attending' ? 'info'
                      : 'default'
            }
            dot
          >
            {STATUS_CONFIG[contact.status]?.label ?? contact.status}
          </Badge>
          {contact.step && (
            <Badge variant="default">
              Paso: {STEP_LABELS[contact.step] ?? contact.step}
            </Badge>
          )}
          {contact.source === 'ad' && (
            <Badge variant="info">Vía Anuncio</Badge>
          )}
          {contact.welcomed && (
            <Badge variant="success">Bienvenido</Badge>
          )}
          {contact.lmCount > 0 && (
            <Badge variant="muted">{contact.lmCount} levanta(s)</Badge>
          )}
        </div>
      )}

      {/* Form */}
      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Datos básicos */}
            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Datos básicos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Nombre *" error={errors.name?.message} {...register('name')} />
                <Input label="Teléfono" placeholder="+593..." {...register('phone')} />
              </div>
            </div>

            {/* Producto y ubicación */}
            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Producto y ubicación</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Producto"
                  options={productOptions}
                  {...register('product')}
                />
                <Input label="Ciudad" {...register('city')} />
              </div>
            </div>

            {/* Estado del pipeline */}
            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Estado del pipeline</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Estado"
                  options={[
                    { value: 'new', label: 'Nuevo' },
                    { value: 'attending', label: 'Atendiendo' },
                    { value: 'hot', label: 'Caliente' },
                    { value: 'closed', label: 'Cerrado' },
                    { value: 'dead', label: 'Muerto' },
                  ]}
                  {...register('status')}
                />
                <Select
                  label="Paso"
                  options={[
                    { value: 'greeting', label: 'Saludo' },
                    { value: 'city', label: 'Ciudad' },
                    { value: 'package', label: 'Catálogo' },
                    { value: 'use', label: 'Uso' },
                    { value: 'price', label: 'Precio' },
                    { value: 'close', label: 'Cierre' },
                    { value: 'levanta', label: 'Levanta' },
                  ]}
                  {...register('step')}
                />
              </div>
            </div>

            {/* Origen */}
            <div>
              <h3 className="text-sm font-semibold text-surface-700 mb-3">Origen</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Fuente" placeholder="Facebook, Referido, ad..." {...register('source')} />
                <Input label="Producto del anuncio" placeholder="Solo si source = ad" {...register('adProduct')} />
              </div>
            </div>

            {/* Notas */}
            <Textarea label="Notas" rows={4} placeholder="Notas sobre el cliente..." {...register('notes')} />

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => router.back()}>
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {isNew ? 'Crear Contacto' : 'Guardar Cambios'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
