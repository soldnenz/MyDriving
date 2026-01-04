import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, InfoIcon } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
}

export default function Toast({
  message,
  type = 'success',
  isVisible,
  onClose,
  duration = 3000
}: ToastProps) {
  // Auto close after duration
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);
  
  if (!isVisible) return null;
  
  // Toast styling based on type
  const toastClasses = {
    base: 'fixed bottom-20 left-1/2 transform -translate-x-1/2 z-50 flex items-center rounded-lg shadow-lg px-4 py-3 min-w-max max-w-md',
    success: 'bg-emerald-50 border border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border border-red-200 text-red-800',
    info: 'bg-primary-50 border border-primary-200 text-primary-800'
  };
  
  // Icon based on type
  const ToastIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-emerald-500 mr-2" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500 mr-2" />;
      case 'info':
      default:
        return <InfoIcon className="h-5 w-5 text-primary-500 mr-2" />;
    }
  };
  
  return (
    <div className={`${toastClasses.base} ${toastClasses[type]}`}>
      <ToastIcon />
      <span className="text-sm font-medium">{message}</span>
      <button
        onClick={onClose}
        className="ml-3 p-1 hover:bg-black hover:bg-opacity-5 rounded-full"
      >
        <X className="h-4 w-4 opacity-60" />
      </button>
    </div>
  );
}
