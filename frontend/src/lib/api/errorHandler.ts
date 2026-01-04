/**
 * Error Handler
 * Утилита для обработки ошибок API с локализацией
 */

import { ApiError } from './errors';
import { useTranslation } from 'react-i18next';

/**
 * Получить локализованное сообщение об ошибке
 */
export function getLocalizedErrorMessage(error: ApiError, t: (key: string) => string): string {
  // Пытаемся найти локализованное сообщение по коду ошибки
  const errorKey = `errors.codes.${error.code}`;
  const localizedMessage = t(errorKey);
  
  // Если локализация найдена и не равна ключу (т.е. не fallback)
  if (localizedMessage && localizedMessage !== errorKey) {
    return localizedMessage;
  }
  
  // Если локализация не найдена, используем сообщение из ошибки
  if (error.message) {
    return error.message;
  }
  
  // Fallback на общее сообщение
  return t('errors.generic');
}

/**
 * Хук для обработки ошибок API
 */
export function useErrorHandler() {
  const { t } = useTranslation();
  
  const handleError = (error: unknown): string => {
    if (error instanceof ApiError) {
      return getLocalizedErrorMessage(error, t);
    }
    
    if (error instanceof Error) {
      return error.message || t('errors.generic');
    }
    
    return t('errors.generic');
  };
  
  return { handleError, t };
}

