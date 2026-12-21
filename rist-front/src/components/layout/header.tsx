'use client';

import { useAuth } from '@/providers/auth-provider';
import { Avatar } from '@/components/ui/avatar';
import { ThemeToggle } from './theme-toggle';
import {
  DropdownMenu,
  DropdownItem,
  DropdownSeparator,
  DropdownLabel,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface HeaderProps {
  collapsed: boolean;
  onMobileMenuOpen: () => void;
}

export function Header({ collapsed, onMobileMenuOpen }: HeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-16 flex items-center justify-between gap-4 px-4 md:px-6 bg-surface-0/80 backdrop-blur-md border-b border-surface-100 transition-all duration-300',
        collapsed ? 'lg:pl-[96px]' : 'lg:pl-[284px]'
      )}
    >
      {/* Left side: mobile hamburger + breadcrumb area */}
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        <button
          onClick={onMobileMenuOpen}
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-surface-500 hover:text-surface-700 hover:bg-surface-100 transition-colors"
          aria-label="Abrir menú"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-5 h-5">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Search bar */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 w-64 rounded-lg bg-surface-50 border border-surface-200 text-surface-400 text-sm cursor-text hover:border-surface-300 transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4 flex-shrink-0">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Buscar...</span>
          <kbd className="ml-auto text-2xs font-mono px-1.5 py-0.5 rounded bg-surface-100 text-surface-400 border border-surface-200">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right side: actions */}
      <div className="flex items-center gap-1">
        {/* Notifications bell */}
        <button
          className="relative w-9 h-9 rounded-lg flex items-center justify-center text-surface-500 hover:text-surface-700 hover:bg-surface-100 transition-colors"
          aria-label="Notificaciones"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {/* Notification dot */}
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-surface-0" />
        </button>

        {/* Theme toggle */}
        <ThemeToggle />

        {/* User menu */}
        {user && (
          <DropdownMenu
            align="right"
            trigger={
              <button className="flex items-center gap-2.5 ml-2 pl-2 pr-1 py-1 rounded-xl hover:bg-surface-50 transition-colors">
                <Avatar name={user.name} size="sm" />
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-surface-900 leading-tight">{user.name}</p>
                  <p className="text-2xs text-surface-400 leading-tight">
                    {user.role === 'ADMIN' ? 'Superadmin' : user.tenant?.name || 'Cliente'}
                  </p>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 text-surface-400 hidden md:block">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            }
          >
            <DropdownLabel>Mi cuenta</DropdownLabel>
            <DropdownItem
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              }
              onClick={() => { /* navigate to settings */ }}
            >
              Perfil
            </DropdownItem>
            <DropdownItem
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                </svg>
              }
              onClick={() => { /* navigate to settings */ }}
            >
              Configuración
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem
              danger
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              }
              onClick={logout}
            >
              Cerrar Sesión
            </DropdownItem>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
