/**
 * API Client
 * Централизованный клиент для всех API запросов
 */

import { API_CONFIG } from '../../config/api.config';
import {
  parseApiResponse,
  createApiError,
  handleNetworkError,
  ApiResponse,
  ApiError,
  ApiErrorResponse,
} from './errors';

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  retry?: boolean;
}

/**
 * Получить токен авторизации
 */
function getAuthToken(): string | null {
  return localStorage.getItem(API_CONFIG.auth.tokenStorageKey);
}

/**
 * Получить заголовки для запроса
 */
function getHeaders(options?: RequestOptions): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Копируем существующие заголовки
  if (options?.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, options.headers);
    }
  }

  // Добавляем токен авторизации, если не указано skipAuth
  if (!options?.skipAuth) {
    const token = getAuthToken();
    if (token) {
      headers[API_CONFIG.auth.tokenHeader] = `${API_CONFIG.auth.tokenPrefix} ${token}`;
    }
  }

  return headers;
}

/**
 * Проверяет, нужно ли повторять запрос при ошибке
 */
function shouldRetry(error: unknown, statusCode?: number): boolean {
  // Не повторяем при клиентских ошибках (4xx) - это ошибки пользователя
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    return false;
  }
  
  // Повторяем только при сетевых ошибках и серверных ошибках (5xx)
  if (error instanceof ApiError) {
    // Не повторяем при клиентских ошибках
    if (error.statusCode >= 400 && error.statusCode < 500) {
      return false;
    }
    // Повторяем при серверных ошибках и сетевых ошибках
    return error.statusCode >= 500 || error.statusCode === 0;
  }
  
  // Для других ошибок (сетевые) - повторяем
  return true;
}

/**
 * Повторная попытка запроса
 */
async function retryRequest<T>(
  url: string,
  options: RequestOptions,
  attempt: number = 1
): Promise<ApiResponse<T>> {
  try {
    return await makeRequest<T>(url, options);
  } catch (error) {
    // Проверяем, нужно ли повторять запрос
    const statusCode = error instanceof ApiError ? error.statusCode : undefined;
    const canRetry = shouldRetry(error, statusCode);
    
    if (
      canRetry &&
      attempt < API_CONFIG.retry.maxAttempts &&
      API_CONFIG.retry.enabled &&
      options.retry !== false
    ) {
      // Ждем перед следующей попыткой
      await new Promise((resolve) =>
        setTimeout(resolve, API_CONFIG.retry.delay * attempt)
      );
      return retryRequest<T>(url, options, attempt + 1);
    }
    throw error;
  }
}

/**
 * Выполнить запрос
 */
async function makeRequest<T>(
  url: string,
  options?: RequestOptions
): Promise<ApiResponse<T>> {
  const fullUrl = url.startsWith('http') ? url : `${API_CONFIG.baseURL}${url}`;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    API_CONFIG.timeout
  );

  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers: getHeaders(options),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const result = await parseApiResponse<T>(response);

    // Если это ошибка, выбрасываем исключение
    if (!result.success) {
      const apiError = createApiError(result, response.status);
      
      // Если это критическая ошибка (500+, HTML ответы), перенаправляем на страницу ошибки
      if (apiError.isCritical && typeof window !== 'undefined') {
        // Сохраняем текущий URL ДО перенаправления
        const currentUrl = window.location.pathname + window.location.search;
        
        const errorInfo = {
          code: apiError.code,
          message: apiError.message,
          statusCode: apiError.statusCode,
          timestamp: new Date().toISOString(),
          originalUrl: currentUrl, // Сохраняем полный URL страницы с ошибкой
          originalError: apiError.originalError ? String(apiError.originalError) : undefined,
          requestUrl: fullUrl,
          requestMethod: options?.method || 'GET',
        };
        
        // Логируем критическую ошибку перед сохранением
        console.group('🚨 CRITICAL ERROR - Saving to sessionStorage');
        console.error('Error Code:', apiError.code);
        console.error('Error Message:', apiError.message);
        console.error('Status Code:', apiError.statusCode);
        console.error('Is Critical:', apiError.isCritical);
        console.error('Request URL:', fullUrl);
        console.error('Request Method:', options?.method || 'GET');
        console.error('Current URL:', currentUrl);
        console.error('Full Error Info:', errorInfo);
        console.error('Original Error:', apiError.originalError);
        console.error('Full ApiError Object:', apiError);
        console.groupEnd();
        
        // Сохраняем в sessionStorage
        try {
          sessionStorage.setItem('criticalError', JSON.stringify(errorInfo));
          console.log('✅ Critical error saved to sessionStorage');
        } catch (e) {
          console.error('❌ Failed to save critical error to sessionStorage:', e);
        }
        
        // Перенаправляем на страницу ошибки
        console.log('🔄 Redirecting to /error page...');
        window.location.href = '/error';
        
        // Не выбрасываем ошибку, так как уже перенаправили
        return {
          success: false,
          error: true,
          code: apiError.code,
          message: apiError.message,
          isCritical: true,
        } as ApiErrorResponse as ApiResponse<T>;
      }
      
      // Сохраняем статус код в ошибке для проверки в retry
      throw apiError;
    }

    return result;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    // Обработка сетевых ошибок
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(
        'TIMEOUT_ERROR',
        'Превышено время ожидания ответа',
        408,
        error
      );
    }

    throw handleNetworkError(error);
  }
}

/**
 * API Client
 */
export const apiClient = {
  /**
   * GET запрос
   */
  get<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return retryRequest<T>(url, {
      ...options,
      method: 'GET',
    });
  },

  /**
   * POST запрос
   */
  post<T>(
    url: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return retryRequest<T>(url, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  /**
   * PUT запрос
   */
  put<T>(
    url: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return retryRequest<T>(url, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  /**
   * PATCH запрос
   */
  patch<T>(
    url: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return retryRequest<T>(url, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  /**
   * DELETE запрос
   */
  delete<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return retryRequest<T>(url, {
      ...options,
      method: 'DELETE',
    });
  },
};

/**
 * Сохранить токен авторизации
 */
export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(API_CONFIG.auth.tokenStorageKey, token);
  } else {
    localStorage.removeItem(API_CONFIG.auth.tokenStorageKey);
  }
}

/**
 * Очистить токен авторизации
 */
export function clearAuthToken(): void {
  localStorage.removeItem(API_CONFIG.auth.tokenStorageKey);
}

