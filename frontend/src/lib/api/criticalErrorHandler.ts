/**
 * Critical Error Handler
 * Обработчик критических ошибок с перенаправлением на страницу ошибки
 */

import { ApiError } from './errors';

/**
 * Проверяет, является ли ошибка критической
 */
export function isCriticalError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.isCritical || error.statusCode >= 500;
  }
  
  return false;
}

/**
 * Обрабатывает критическую ошибку и перенаправляет на страницу ошибки
 */
export function handleCriticalError(error: unknown, navigate: (path: string) => void): void {
  if (isCriticalError(error)) {
    // Сохраняем информацию об ошибке в sessionStorage для отображения на странице
    const errorInfo = {
      code: error instanceof ApiError ? error.code : 'UNKNOWN_ERROR',
      message: error instanceof ApiError ? error.message : 'Неизвестная ошибка',
      statusCode: error instanceof ApiError ? error.statusCode : 500,
      timestamp: new Date().toISOString(),
    };
    
    sessionStorage.setItem('criticalError', JSON.stringify(errorInfo));
    
    // Перенаправляем на страницу критической ошибки
    navigate('/error');
  }
}


