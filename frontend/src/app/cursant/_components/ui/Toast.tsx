import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  type: ToastType;
  title: string;
  description?: string;
  duration?: number; // in milliseconds
  onClose?: () => void;
}

export default function Toast({
  type,
  title,
  description,
  duration = 5000,
  onClose
}: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);
  
  // Auto-close after duration
  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) setTimeout(onClose, 300); // Allow animation to complete
      }, duration);
      
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);
  
  // Handle close
  const handleClose = () => {
    setIsVisible(false);
    if (onClose) setTimeout(onClose, 300); // Allow animation to complete
  };
  
  // Get icon based on type
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'info':
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };
  
  // Get background color based on type
  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'info':
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };
  
  return (
    <div 
      className={`
        fixed top-4 left-1/2 transform -translate-x-1/2 z-50
        max-w-md w-full mx-auto px-4 pointer-events-none
        transition-all duration-300 ease-in-out
        ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}
      `}
    >
      <div 
        className={`
          flex items-start p-4 rounded-lg shadow-md border pointer-events-auto
          ${getBgColor()}
        `}
      >
        {/* Icon */}
        <div className="flex-shrink-0 mr-3">
          {getIcon()}
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-primary-900">
            {title}
          </p>
          {description && (
            <p className="mt-1 text-sm text-primary-700">
              {description}
            </p>
          )}
        </div>
        
        {/* Close button */}
        <div className="ml-3 flex-shrink-0">
          <button
            type="button"
            className="p-1 rounded-full hover:bg-white/50"
            onClick={handleClose}
          >
            <X className="h-4 w-4 text-primary-500" />
          </button>
        </div>
      </div>
    </div>
  );
}