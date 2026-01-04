/**
 * Alert Component
 * Компонент для отображения всплывающих уведомлений
 */

import React from 'react';
import { X } from 'lucide-react';

export type AlertType = 'error' | 'success' | 'warning' | 'info';

export interface Alert {
  id: string;
  type: AlertType;
  message: string;
  duration?: number;
}

interface AlertProps {
  alert: Alert;
  onClose: (id: string) => void;
}

const alertStyles: Record<AlertType, string> = {
  error: 'bg-red-50 border-red-200 text-red-800',
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
};

const iconColors: Record<AlertType, string> = {
  error: 'text-red-500',
  success: 'text-green-500',
  warning: 'text-yellow-500',
  info: 'text-blue-500',
};

export const AlertComponent: React.FC<AlertProps> = ({ alert, onClose }) => {
  // Автоматическое закрытие отключено - алерты закрываются только вручную
  // useEffect(() => {
  //   if (alert.duration && alert.duration > 0) {
  //     const timer = setTimeout(() => {
  //       onClose(alert.id);
  //     }, alert.duration);

  //     return () => clearTimeout(timer);
  //   }
  // }, [alert.id, alert.duration, onClose]);

  return (
    <div
      className={`
        relative flex items-start gap-3 p-4 rounded-lg border shadow-lg
        animate-fade-in
        ${alertStyles[alert.type]}
        max-w-md w-full
        transition-all duration-300 ease-in-out
      `}
      role="alert"
    >
      {/* Крестик слева в углу, выровнен по тексту */}
      <button
        onClick={() => onClose(alert.id)}
        className={`
          absolute left-2 p-0.5
          hover:bg-black/10 active:bg-black/20
          transition-colors duration-150
          ${iconColors[alert.type]}
          flex-shrink-0
          z-10
          flex items-center justify-center
        `}
        aria-label="Закрыть"
        style={{ 
          top: '1rem', // Выравниваем с padding текста (p-4 = 1rem)
        }}
      >
        <X className="w-3 h-3" />
      </button>

      {/* Сообщение */}
      <div className="flex-1 pl-7 pr-2">
        <p className="text-sm font-medium leading-relaxed break-words py-0.5">
          {alert.message}
        </p>
      </div>
    </div>
  );
};

