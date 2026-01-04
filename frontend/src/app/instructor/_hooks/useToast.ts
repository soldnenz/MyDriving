import { useState } from 'react';
import { ToastType } from '../_components/ui/Toast';

interface ToastState {
  message: string;
  type: ToastType;
  isVisible: boolean;
}

export default function useToast() {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'success',
    isVisible: false
  });
  
  // Show a toast message
  const showToast = (message: string, type: ToastType = 'success') => {
    // Hide any existing toast first
    if (toast.isVisible) {
      hideToast();
      
      // Small delay to ensure animation completes before showing new toast
      setTimeout(() => {
        setToast({ message, type, isVisible: true });
      }, 100);
    } else {
      setToast({ message, type, isVisible: true });
    }
  };
  
  // Hide the toast
  const hideToast = () => {
    setToast(prevToast => ({ ...prevToast, isVisible: false }));
  };
  
  // Convenience methods for different toast types
  const showSuccessToast = (message: string) => showToast(message, 'success');
  const showErrorToast = (message: string) => showToast(message, 'error');
  const showInfoToast = (message: string) => showToast(message, 'info');
  
  return {
    toast,
    showToast,
    hideToast,
    showSuccessToast,
    showErrorToast,
    showInfoToast
  };
}
