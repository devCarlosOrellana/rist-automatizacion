'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useProduct, useCreateProduct, useUpdateProduct } from '@/hooks/use-api';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';

// ─── Schema ──────────────────────────────────────────────
const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  slug: z.string().min(1, 'Slug requerido'),
  description: z.string().optional(),
  image: z.string().optional(),
  active: z.boolean(),
});

type FormData = z.infer<typeof schema>;

// ─── Types ───────────────────────────────────────────────
interface UploadedFile {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  mediaType: string;
}

interface MediaFileRecord {
  id: string;
  packageId: string;
  filename: string;
  path: string;
  mimeType: string;
  size: number;
  order: number;
  caption?: string;
}

interface PackageRecord {
  id: string;
  productId: string;
  name: string;
  type: string;
  files: MediaFileRecord[];
}

// ─── Helpers ─────────────────────────────────────────────
function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getAcceptForType(type: string) {
  switch (type) {
    case 'image': return 'image/jpeg,image/png,image/webp,image/gif';
    case 'audio': return 'audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/aac';
    case 'video': return 'video/mp4,video/webm,video/quicktime';
    default: return '';
  }
}

function getMediaIcon(type: string) {
  switch (type) {
    case 'image':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      );
    case 'audio':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case 'video':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5">
          <rect x="2" y="4" width="15" height="16" rx="2" />
          <path d="m17 8 5-3v14l-5-3" />
        </svg>
      );
    default: return null;
  }
}

// ─── Step Indicator ─────────────────────────────────────
function StepIndicator({ steps, current }: { steps: { label: string; done: boolean; active: boolean }[]; current: number }) {
  return (
    <div className="flex items-center gap-0 w-full">
      {steps.map((step, i) => (
        <div key={i} className="flex items-center flex-1 last:flex-none">
          <div className="flex items-center gap-2.5">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 transition-all
              ${step.done
                ? 'bg-green-500 text-white'
                : step.active
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                  : 'bg-surface-100 text-surface-400'
              }
            `}>
              {step.done ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="w-4 h-4">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                i + 1
              )}
            </div>
            <span className={`text-sm font-medium whitespace-nowrap hidden sm:inline ${
              step.active ? 'text-surface-900' : step.done ? 'text-green-600' : 'text-surface-400'
            }`}>
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mx-3 rounded-full transition-colors ${
              step.done ? 'bg-green-300' : 'bg-surface-200'
            }`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Upload Zone Component ───────────────────────────────
function UploadZone({
  mediaType,
  onUpload,
  uploading,
  multiple = true,
}: {
  mediaType: string;
  onUpload: (files: FileList) => void;
  uploading: boolean;
  multiple?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const labels: Record<string, string> = {
    image: 'Arrastra fotos aquí o haz clic para seleccionar',
    audio: 'Arrastra audios aquí o haz clic para seleccionar',
    video: 'Arrastra videos aquí o haz clic para seleccionar',
  };

  const limits: Record<string, string> = {
    image: 'JPG, PNG, WebP, GIF — máx. 10MB',
    audio: 'MP3, OGG, WAV, M4A — máx. 16MB',
    video: 'MP4, WebM — máx. 50MB',
  };

  return (
    <div
      onClick={() => !uploading && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (!uploading && e.dataTransfer.files.length > 0) {
          onUpload(e.dataTransfer.files);
        }
      }}
      className={`
        relative flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer
        transition-all duration-200
        ${dragOver
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30'
          : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50 dark:hover:bg-surface-100/5'
        }
        ${uploading ? 'pointer-events-none opacity-60' : ''}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={getAcceptForType(mediaType)}
        multiple={multiple}
        onChange={(e) => e.target.files && onUpload(e.target.files)}
      />
      {uploading ? (
        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      ) : (
        <div className="p-2.5 rounded-xl bg-surface-100 text-surface-400">
          {getMediaIcon(mediaType)}
        </div>
      )}
      <p className="text-sm text-surface-600 text-center">
        {uploading ? 'Subiendo...' : labels[mediaType]}
      </p>
      <p className="text-xs text-surface-400">{limits[mediaType]}</p>
    </div>
  );
}

// ─── Media Preview Item ──────────────────────────────────
function MediaItem({
  file,
  onRemove,
  removing,
}: {
  file: MediaFileRecord;
  onRemove: () => void;
  removing: boolean;
}) {
  const isImage = file.mimeType.startsWith('image/');
  const isAudio = file.mimeType.startsWith('audio/');
  const isVideo = file.mimeType.startsWith('video/');

  return (
    <div className={`
      group relative rounded-xl border border-surface-200 overflow-hidden
      transition-all duration-200 hover:shadow-md hover:border-surface-300
      ${removing ? 'opacity-50 pointer-events-none' : ''}
    `}>
      {isImage && (
        <div className="aspect-square bg-surface-50 flex items-center justify-center overflow-hidden">
          <img src={file.path} alt={file.filename} className="w-full h-full object-cover" loading="lazy" />
        </div>
      )}

      {isAudio && (
        <div className="p-4 bg-surface-50">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
              {getMediaIcon('audio')}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-surface-700 truncate">{file.filename}</p>
              <p className="text-xs text-surface-400">{formatFileSize(file.size)}</p>
            </div>
          </div>
          <audio controls className="w-full h-8" preload="metadata">
            <source src={file.path} type={file.mimeType} />
          </audio>
        </div>
      )}

      {isVideo && (
        <div className="aspect-video bg-black flex items-center justify-center overflow-hidden">
          <video src={file.path} className="w-full h-full object-contain" controls preload="metadata" />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-surface-0">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-surface-600 truncate">{file.filename}</p>
          <p className="text-xs text-surface-400">{formatFileSize(file.size)}</p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors opacity-0 group-hover:opacity-100"
          title="Eliminar"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════
export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';

  const { data: product, isLoading, refetch } = useProduct(isNew ? undefined : id);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  // Step & Media state
  const [currentStep, setCurrentStep] = useState(isNew ? 0 : 0);
  const [mediaTab, setMediaTab] = useState('image');
  const [uploading, setUploading] = useState(false);
  const [removingFile, setRemovingFile] = useState<string | null>(null);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', slug: '', description: '', image: '', active: true },
  });

  const active = watch('active');
  const currentImage = watch('image');

  // Load product data into form
  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        slug: product.slug,
        description: product.description || '',
        image: product.image || '',
        active: product.active,
      });
      if ((product as any).packages) {
        setPackages((product as any).packages);
      }
    }
  }, [product, reset]);

  // Auto-generate slug from name
  const name = watch('name');
  const [slugTouched, setSlugTouched] = useState(false);
  useEffect(() => {
    if (!slugTouched && isNew && name) {
      const slug = name
        .toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setValue('slug', slug);
    }
  }, [name, isNew, slugTouched, setValue]);

  // ─── Upload main image ────────────────────────────────
  async function handleImageUpload(files: FileList) {
    const file = files[0];
    if (!file) return;

    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post<UploadedFile>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setValue('image', data.url);
      toast({ type: 'success', message: 'Imagen subida' });
    } catch {
      toast({ type: 'error', message: 'Error al subir imagen' });
    } finally {
      setImageUploading(false);
    }
  }

  // ─── Save product ──────────────────────────────────────
  async function onSubmit(data: FormData) {
    try {
      const payload = {
        ...data,
        description: data.description || undefined,
        image: data.image || undefined,
      };
      if (isNew) {
        const created = await createMutation.mutateAsync(payload as any);
        toast({ type: 'success', message: 'Producto creado correctamente' });
        router.push(`/products/${(created as any).id}`);
      } else {
        await updateMutation.mutateAsync({ id, ...payload } as any);
        toast({ type: 'success', message: 'Producto actualizado' });
      }
    } catch {
      toast({ type: 'error', message: 'Error al guardar' });
    }
  }

  // ─── Ensure a Package exists for this product ──────────
  const getOrCreatePackage = useCallback(async (mediaType: string) => {
    const typeMap: Record<string, string> = {
      image: 'product',
      audio: 'audio',
      video: 'product',
    };
    const pkgType = typeMap[mediaType] || 'product';

    let pkg = packages.find((p) => p.type === pkgType);
    if (pkg) return pkg;

    const { data } = await api.post('/packages', {
      productId: id,
      name: `Media ${product?.name || ''}`.trim(),
      type: pkgType,
      active: true,
    });

    const newPkg = { ...data, files: data.files || [] };
    setPackages((prev) => [...prev, newPkg]);
    return newPkg;
  }, [packages, id, product?.name]);

  // ─── Upload media files ────────────────────────────────
  async function handleMediaUpload(files: FileList) {
    if (!id || isNew) return;

    setUploading(true);
    try {
      const pkg = await getOrCreatePackage(mediaTab);

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        const { data: uploaded } = await api.post<UploadedFile>('/uploads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const { data: mediaFile } = await api.post(`/packages/${pkg.id}/files`, {
          filename: uploaded.originalName,
          path: uploaded.url,
          mimeType: uploaded.mimeType,
          size: uploaded.size,
          order: (pkg.files?.length || 0) + i,
        });

        setPackages((prev) =>
          prev.map((p) =>
            p.id === pkg.id
              ? { ...p, files: [...(p.files || []), mediaFile] }
              : p
          )
        );
      }

      toast({ type: 'success', message: `${files.length} archivo(s) subido(s)` });
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Error al subir archivos';
      toast({ type: 'error', message: msg });
    } finally {
      setUploading(false);
    }
  }

  // ─── Remove media file ─────────────────────────────────
  async function handleRemoveFile(packageId: string, fileId: string) {
    setRemovingFile(fileId);
    try {
      await api.delete(`/packages/${packageId}/files/${fileId}`);
      setPackages((prev) =>
        prev.map((p) =>
          p.id === packageId
            ? { ...p, files: p.files.filter((f) => f.id !== fileId) }
            : p
        )
      );
      toast({ type: 'success', message: 'Archivo eliminado' });
    } catch {
      toast({ type: 'error', message: 'Error al eliminar archivo' });
    } finally {
      setRemovingFile(null);
    }
  }

  // ─── Get files by media type ───────────────────────────
  function getFilesByType(type: string): (MediaFileRecord & { packageId: string })[] {
    const result: (MediaFileRecord & { packageId: string })[] = [];
    for (const pkg of packages) {
      for (const file of (pkg.files || [])) {
        if (file.mimeType.startsWith(`${type}/`)) {
          result.push({ ...file, packageId: pkg.id });
        }
      }
    }
    return result;
  }

  // ─── Loading state ─────────────────────────────────────
  if (!isNew && isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ─── Step definitions ──────────────────────────────────
  const hasBasicInfo = !isNew;
  const hasImage = !!currentImage;
  const totalMedia = getFilesByType('image').length + getFilesByType('audio').length + getFilesByType('video').length;

  const steps = [
    { label: 'Información básica', done: hasBasicInfo, active: currentStep === 0 },
    { label: 'Imagen principal', done: hasImage, active: currentStep === 1 },
    { label: 'Multimedia WhatsApp', done: totalMedia > 0, active: currentStep === 2 },
  ];

  const mediaTabs = [
    { value: 'image', label: 'Fotos', count: getFilesByType('image').length },
    { value: 'audio', label: 'Audios', count: getFilesByType('audio').length },
    { value: 'video', label: 'Videos', count: getFilesByType('video').length },
  ];

  const currentFiles = getFilesByType(mediaTab);

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/products')}
          className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-100 text-surface-500 transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-surface-900 font-heading">
            {isNew ? 'Nuevo Producto' : `Editar: ${product?.name}`}
          </h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {isNew
              ? 'Completa la información para crear el producto'
              : 'Información del producto y archivos multimedia para WhatsApp'
            }
          </p>
        </div>
      </div>

      {/* ─── Step Indicator ──────────────────────────────── */}
      <div className="bg-surface-0 border border-surface-200 rounded-xl p-4">
        <StepIndicator steps={steps} current={currentStep} />
      </div>

      {/* ═══ STEP 1: Información básica ══════════════════════ */}
      <Card className={currentStep !== 0 && isNew ? 'opacity-50 pointer-events-none' : ''}>
        <div
          className="px-5 pt-5 pb-3 cursor-pointer flex items-center justify-between"
          onClick={() => setCurrentStep(0)}
        >
          <h2 className="text-sm font-semibold text-surface-900 flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
              currentStep === 0 ? 'bg-brand-600 text-white' : hasBasicInfo ? 'bg-green-500 text-white' : 'bg-surface-200 text-surface-500'
            }`}>
              {hasBasicInfo && currentStep !== 0 ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="w-3.5 h-3.5"><polyline points="20 6 9 17 4 12" /></svg>
              ) : '1'}
            </span>
            Información básica
          </h2>
          {currentStep !== 0 && (
            <span className="text-xs text-brand-600 font-medium">Editar</span>
          )}
        </div>
        {currentStep === 0 && (
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Nombre *"
                  error={errors.name?.message}
                  placeholder="Ej: Triciclo Eléctrico"
                  {...register('name')}
                />
                <Input
                  label="Slug *"
                  error={errors.slug?.message}
                  placeholder="triciclo-electrico"
                  {...register('slug', { onChange: () => setSlugTouched(true) })}
                />
              </div>

              <Textarea
                label="Descripción"
                error={errors.description?.message}
                placeholder="Describe el producto para que el asistente de WhatsApp pueda informar a los clientes..."
                rows={8}
                {...register('description')}
              />

              <Switch
                checked={active}
                onChange={(v) => setValue('active', v)}
                label="Producto activo"
              />
              <p className="text-xs text-surface-400 -mt-3">
                Los productos inactivos no aparecen en el asistente WhatsApp
              </p>

              <div className="flex justify-end gap-3 pt-2 border-t border-surface-100">
                <Button type="button" variant="secondary" onClick={() => router.push('/products')}>
                  Cancelar
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  {isNew ? 'Crear Producto' : 'Guardar Cambios'}
                </Button>
              </div>
            </form>
          </CardContent>
        )}
      </Card>

      {/* ═══ STEP 2: Imagen principal ════════════════════════ */}
      {!isNew && (
        <Card className={currentStep === 0 && isNew ? 'opacity-50 pointer-events-none' : ''}>
          <div
            className="px-5 pt-5 pb-3 cursor-pointer flex items-center justify-between"
            onClick={() => !isNew && setCurrentStep(1)}
          >
            <h2 className="text-sm font-semibold text-surface-900 flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep === 1 ? 'bg-brand-600 text-white' : hasImage ? 'bg-green-500 text-white' : 'bg-surface-200 text-surface-500'
              }`}>
                {hasImage && currentStep !== 1 ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="w-3.5 h-3.5"><polyline points="20 6 9 17 4 12" /></svg>
                ) : '2'}
              </span>
              Imagen principal
            </h2>
            {hasImage && currentStep !== 1 && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg overflow-hidden border border-surface-200">
                  <img src={currentImage!} alt="" className="w-full h-full object-cover" />
                </div>
                <span className="text-xs text-brand-600 font-medium">Cambiar</span>
              </div>
            )}
          </div>
          {currentStep === 1 && (
            <CardContent>
              <p className="text-xs text-surface-400 mb-4">
                Esta imagen se muestra como portada del producto en el panel y puede enviarse por WhatsApp.
              </p>

              {currentImage ? (
                <div className="flex items-start gap-4">
                  <div className="relative group w-48 h-48 rounded-xl overflow-hidden border border-surface-200">
                    <img src={currentImage} alt="Producto" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          className="p-2 rounded-lg bg-white/90 text-surface-700 hover:bg-white transition-colors"
                          title="Cambiar"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setValue('image', '');
                            await updateMutation.mutateAsync({ id, image: null } as any);
                            toast({ type: 'success', message: 'Imagen eliminada' });
                          }}
                          className="p-2 rounded-lg bg-white/90 text-red-500 hover:bg-white transition-colors"
                          title="Eliminar"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-surface-600">Imagen actual del producto</p>
                    <p className="text-xs text-surface-400 mt-1">Pasa el mouse sobre la imagen para cambiarla o eliminarla</p>
                  </div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                  />
                </div>
              ) : (
                <div
                  onClick={() => !imageUploading && imageInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed border-surface-200 hover:border-brand-400 hover:bg-brand-50/50 dark:hover:bg-brand-950/20 cursor-pointer transition-all"
                >
                  <input
                    ref={imageInputRef}
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                  />
                  {imageUploading ? (
                    <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <div className="p-3 rounded-xl bg-surface-100 text-surface-400">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-6 h-6">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="m21 15-5-5L5 21" />
                        </svg>
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-surface-600">Haz clic para subir una imagen</p>
                        <p className="text-xs text-surface-400 mt-1">JPG, PNG, WebP, GIF — máx. 10MB</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-surface-100">
                <Button variant="secondary" onClick={() => setCurrentStep(0)}>
                  Volver
                </Button>
                <Button onClick={() => setCurrentStep(2)}>
                  Continuar al Paso 3
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* ═══ STEP 3: Multimedia para WhatsApp ════════════════ */}
      {!isNew && (
        <Card>
          <div
            className="px-5 pt-5 pb-3 cursor-pointer flex items-center justify-between"
            onClick={() => !isNew && setCurrentStep(2)}
          >
            <h2 className="text-sm font-semibold text-surface-900 flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep === 2 ? 'bg-brand-600 text-white' : totalMedia > 0 ? 'bg-green-500 text-white' : 'bg-surface-200 text-surface-500'
              }`}>
                {totalMedia > 0 && currentStep !== 2 ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="w-3.5 h-3.5"><polyline points="20 6 9 17 4 12" /></svg>
                ) : '3'}
              </span>
              Multimedia para WhatsApp
            </h2>
            {totalMedia > 0 && currentStep !== 2 && (
              <span className="text-xs text-surface-500">{totalMedia} archivo(s)</span>
            )}
          </div>
          {currentStep === 2 && (
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <p className="text-xs text-surface-400">
                  Archivos que el asistente enviará a los clientes por WhatsApp
                </p>
                <Tabs tabs={mediaTabs} value={mediaTab} onChange={setMediaTab} />
              </div>

              <p className="text-xs text-surface-500 mb-3 italic">
                {mediaTab === 'image' && 'Fotos del producto que el asistente enviará a los clientes'}
                {mediaTab === 'audio' && 'Audios informativos sobre el producto (precios, características, etc.)'}
                {mediaTab === 'video' && 'Videos cortos del producto en acción'}
              </p>

              {/* Upload zone */}
              <UploadZone
                mediaType={mediaTab}
                onUpload={handleMediaUpload}
                uploading={uploading}
                multiple={mediaTab !== 'video'}
              />

              {/* Files grid */}
              {currentFiles.length > 0 && (
                <div className={`
                  mt-4 gap-4
                  ${mediaTab === 'image'
                    ? 'grid grid-cols-2 sm:grid-cols-3'
                    : mediaTab === 'audio'
                      ? 'grid grid-cols-1 sm:grid-cols-2'
                      : 'grid grid-cols-1'
                  }
                `}>
                  {currentFiles.map((file) => (
                    <MediaItem
                      key={file.id}
                      file={file}
                      onRemove={() => handleRemoveFile(file.packageId, file.id)}
                      removing={removingFile === file.id}
                    />
                  ))}
                </div>
              )}

              {currentFiles.length === 0 && !uploading && (
                <div className="text-center py-6">
                  <div className="inline-flex p-3 rounded-full bg-surface-100 text-surface-400 mb-2">
                    {getMediaIcon(mediaTab)}
                  </div>
                  <p className="text-sm text-surface-400">
                    {mediaTab === 'image' && 'No hay fotos aún. Sube la primera.'}
                    {mediaTab === 'audio' && 'No hay audios aún. Sube el primero.'}
                    {mediaTab === 'video' && 'No hay videos aún. Sube el primero.'}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-surface-100">
                <Button variant="secondary" onClick={() => setCurrentStep(1)}>
                  Volver
                </Button>
                <Button onClick={() => router.push('/products')}>
                  Finalizar
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* Tip for new products */}
      {isNew && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <div>
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
              Paso 1 de 3
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
              Completa la información básica y crea el producto. Después podrás subir la imagen principal y los archivos multimedia para WhatsApp.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
