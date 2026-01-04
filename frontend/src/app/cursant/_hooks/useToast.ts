import { useState, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number; // Duration in ms, default is 5000
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Show a new toast
  const show = useCallback((
    type: ToastType,
    title: string,
    description?: string,
    duration = 5000
  ) => {
    const id = `toast-${Date.now()}`;
    const newToast = { id, type, title, description, duration };
    
    setToasts(prev => [...prev, newToast]);
    
    // Auto-dismiss after duration
    if (duration) {
      setTimeout(() => {
        dismiss(id);
      }, duration);
    }
    
    return id;
  }, []);

  // Show specific toast types
  const success = useCallback((title: string, description?: string) => 
    show('success', title, description), [show]);
  
  const error = useCallback((title: string, description?: string) => 
    show('error', title, description), [show]);
  
  const info = useCallback((title: string, description?: string) => 
    show('info', title, description), [show]);
  
  const warning = useCallback((title: string, description?: string) => 
    show('warning', title, description), [show]);

  // Dismiss a toast by id
  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Dismiss all toasts
  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  return { 
    toasts, 
    show, 
    success, 
    error, 
    info, 
    warning, 
    dismiss, 
    dismissAll 
  };
}
