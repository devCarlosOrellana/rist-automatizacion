'use client';

import { useState, useCallback } from 'react';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message?: string;
  description?: string;
}

let globalAddToast: ((toast: Omit<Toast, 'id'>) => void) | null = null;

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Expose globally for use outside React
  globalAddToast = addToast;

  return { toasts, addToast, removeToast };
}

/** Fire a toast from anywhere (must have ToastContainer mounted) */
export function toast(t: Omit<Toast, 'id'>) {
  if (globalAddToast) globalAddToast(t);
}
