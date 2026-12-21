'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/layout/theme-toggle';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(4, 'Mínimo 4 caracteres'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginForm) {
    try {
      setError('');
      await login(data);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Credenciales inválidas');
    }
  }

  return (
    <div className="min-h-dvh flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-brand-600 items-center justify-center p-12">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative z-10 max-w-md text-white">
          {/* Logo */}
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-8">
            <span className="text-3xl font-bold">R</span>
          </div>

          <h2 className="text-4xl font-bold mb-4 font-heading">
            RIST Servis
          </h2>
          <p className="text-lg text-white/80 mb-8 leading-relaxed">
            Automatiza tu proceso de ventas por WhatsApp. Gestiona contactos,
            productos, citas y métricas desde un solo lugar.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2">
            {['CRM WhatsApp', 'Catálogo Digital', 'Métricas en Vivo', 'IA Integrada'].map((feature) => (
              <span
                key={feature}
                className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur text-sm text-white/90"
              >
                {feature}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-surface-0">
        <div className="w-full max-w-sm">
          {/* Theme toggle */}
          <div className="absolute top-4 right-4">
            <ThemeToggle />
          </div>

          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg">R</span>
            </div>
            <span className="text-xl font-bold text-surface-900 font-heading">RIST Servis</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-surface-900 font-heading">Bienvenido</h1>
            <p className="text-surface-500 mt-1">Ingresa tus credenciales para continuar</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Correo electrónico"
              type="email"
              placeholder="tu@email.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Contraseña"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" loading={isSubmitting}>
              Iniciar Sesión
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-surface-400">
            © {new Date().getFullYear()} RIST Servis. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </div>
  );
}
