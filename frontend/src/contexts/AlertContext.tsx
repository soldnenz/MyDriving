/**
 * Alert Context
 * Контекст для управления всплывающими уведомлениями
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertComponent, Alert, AlertType } from '../components/ui/Alert';
import { API_CONFIG } from '../config/api.config';

interface AlertContextType {
  showAlert: (type: AlertType, message: string, duration?: number) => void;
  showError: (message: string, duration?: number) => void;
  showSuccess: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  removeAlert: (id: string) => void;
  clearAll: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

interface AlertProviderProps {
  children: React.ReactNode;
}

export const AlertProvider: React.FC<AlertProviderProps> = ({ children }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  }, []);

  const addAlert = useCallback(
    (type: AlertType, message: string, duration?: number) => {
      const id = `alert-${Date.now()}-${Math.random()}`;
      const newAlert: Alert = {
        id,
        type,
        message,
        // Автоматическое закрытие отключено - алерты закрываются только вручную
        // Если duration явно указан и > 0, то используем его, иначе не закрываем автоматически
        duration: duration !== undefined && duration > 0 ? duration : undefined,
      };

      setAlerts((prev) => {
        const updated = [...prev, newAlert];
        // Ограничиваем количество видимых уведомлений
        return updated.slice(-API_CONFIG.notifications.maxVisible);
      });
    },
    []
  );

  const showAlert = useCallback(
    (type: AlertType, message: string, duration?: number) => {
      addAlert(type, message, duration);
    },
    [addAlert]
  );

  const showError = useCallback(
    (message: string, duration?: number) => {
      addAlert('error', message, duration);
    },
    [addAlert]
  );

  const showSuccess = useCallback(
    (message: string, duration?: number) => {
      addAlert('success', message, duration);
    },
    [addAlert]
  );

  const showWarning = useCallback(
    (message: string, duration?: number) => {
      addAlert('warning', message, duration);
    },
    [addAlert]
  );

  const showInfo = useCallback(
    (message: string, duration?: number) => {
      addAlert('info', message, duration);
    },
    [addAlert]
  );

  const clearAll = useCallback(() => {
    setAlerts([]);
  }, []);

  const getPositionClasses = () => {
    const position = API_CONFIG.notifications.position;
    // Добавляем отступ сверху для уведомлений, чтобы они не перекрывались хедером (64px высота + 16px отступ)
    switch (position) {
      case 'top-left':
        return 'top-20 left-4';
      case 'top-right':
        return 'top-20 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      default:
        return 'top-20 right-4';
    }
  };

  return (
    <AlertContext.Provider
      value={{
        showAlert,
        showError,
        showSuccess,
        showWarning,
        showInfo,
        removeAlert,
        clearAll,
      }}
    >
      {children}
      
      {/* Контейнер для алертов */}
      <div
        className={`
          fixed pointer-events-none
          ${getPositionClasses()}
          flex flex-col gap-3
          max-h-[calc(100vh-2rem)] overflow-y-auto
          w-full max-w-md
          px-4 sm:px-0
        `}
        style={{ 
          pointerEvents: 'none',
          zIndex: 10000, // Выше чем хедер (z-index: 1000)
        }}
      >
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="pointer-events-auto"
            style={{ pointerEvents: 'auto' }}
          >
            <AlertComponent alert={alert} onClose={removeAlert} />
          </div>
        ))}
      </div>
    </AlertContext.Provider>
  );
};

