/**
 * API Configuration
 * Централизованный конфиг для всех API настроек
 */

export const API_CONFIG = {
  // Базовый URL API
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  
  // Таймауты
  timeout: 30000, // 30 секунд
  
  // Настройки повторных попыток
  retry: {
    enabled: true,
    maxAttempts: 3,
    delay: 1000, // 1 секунда между попытками
  },
  
  // Настройки авторизации
  auth: {
    tokenStorageKey: 'auth_token',
    tokenHeader: 'Authorization',
    tokenPrefix: 'Bearer',
  },
  
  // Настройки уведомлений
  notifications: {
    defaultDuration: 5000, // 5 секунд
    maxVisible: 5, // Максимум 5 уведомлений одновременно
    position: 'top-right' as 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left',
  },
  
  // Настройки обработки ошибок
  errorHandling: {
    showGenericErrors: true,
    logErrors: import.meta.env.DEV, // Логировать только в dev режиме
  },
} as const;

// Типы для конфига
export type ApiConfig = typeof API_CONFIG;

