'use client';

import { useAuth } from '@/providers/auth-provider';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-surface-900 font-heading">Ajustes</h1>
        <p className="text-surface-500 text-sm mt-0.5">Configuración de tu cuenta</p>
      </div>

      {/* Profile card */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-surface-900 mb-4">Perfil</h3>
          <div className="flex items-center gap-4">
            <Avatar name={user?.name ?? '?'} size="lg" />
            <div>
              <p className="font-semibold text-surface-900">{user?.name}</p>
              <p className="text-sm text-surface-500">{user?.email}</p>
              <Badge variant={user?.role === 'ADMIN' ? 'info' : 'default'} className="mt-1">
                {user?.role === 'ADMIN' ? 'Superadministrador' : 'Cliente'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tenant info (for client users) */}
      {user?.tenant && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold text-surface-900 mb-4">Empresa</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-surface-500">Nombre</span>
                <span className="text-sm font-medium text-surface-900">{user.tenant.name}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-surface-100">
                <span className="text-sm text-surface-500">Teléfono</span>
                <span className="text-sm font-medium text-surface-900">{user.tenant.phone}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-surface-100">
                <span className="text-sm text-surface-500">Plan</span>
                <Badge variant="info">{user.tenant.plan}</Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-surface-100">
                <span className="text-sm text-surface-500">Estado</span>
                <Badge variant={user.tenant.active ? 'success' : 'danger'} dot>
                  {user.tenant.active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Theme */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-surface-900 mb-4">Apariencia</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-surface-700">Tema</p>
              <p className="text-xs text-surface-400 mt-0.5">Cambiar entre modo claro y oscuro</p>
            </div>
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
