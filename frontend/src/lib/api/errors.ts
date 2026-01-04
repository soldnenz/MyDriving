/**
 * Error Handling System
 * Система обработки ошибок с маппингом кодов ошибок
 */

export interface ApiErrorResponse {
  success: false;
  error: true;
  code: string;
  message: string;
  isCritical?: boolean; // Флаг критической ошибки (500+, HTML ответы)
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export class ApiError extends Error {
  public isCritical: boolean;

  constructor(
    public code: string,
    public message: string,
    public statusCode: number,
    public originalError?: unknown,
    isCritical?: boolean
  ) {
    super(message);
    this.name = 'ApiError';
    // Критическая ошибка если статус 500+ или явно указано
    this.isCritical = isCritical !== undefined 
      ? isCritical 
      : statusCode >= 500 || code === 'CRITICAL_SERVER_ERROR';
  }
}

/**
 * Маппинг кодов ошибок на HTTP статусы
 */
export const ERROR_CODE_TO_STATUS: Record<string, number> = {
  // Common errors
  COMMON_001: 500,
  COMMON_002: 400,
  COMMON_003: 404,
  COMMON_004: 401,
  COMMON_005: 403,
  COMMON_006: 409,
  COMMON_007: 500,
  
  // Auth errors
  AUTH_001: 401,
  AUTH_002: 404,
  AUTH_003: 409,
  AUTH_004: 401,
  AUTH_005: 401,
  AUTH_006: 400,
  AUTH_007: 400,
  AUTH_008: 400,
  AUTH_009: 400,
  AUTH_010: 400,
  AUTH_011: 400,
  AUTH_012: 400,
  AUTH_013: 400,
  AUTH_014: 400,
  AUTH_015: 400,
  AUTH_016: 409,
  AUTH_017: 400,
  AUTH_018: 400,
  AUTH_019: 400,
  AUTH_020: 400,
  AUTH_021: 500,
  AUTH_022: 400,
  
  // IIN errors
  IIN_001: 400,
  IIN_002: 400,
  IIN_003: 400,
  
  // Internal errors
  INTERNAL_002: 500,
  INTERNAL_004: 500,
};

/**
 * Получить HTTP статус по коду ошибки
 */
export function getStatusCodeFromErrorCode(code: string): number {
  return ERROR_CODE_TO_STATUS[code] || 500;
}

/**
 * Парсинг ответа API
 */
export async function parseApiResponse<T>(
  response: Response
): Promise<ApiResponse<T>> {
  // Сначала читаем текст, чтобы можно было использовать его при ошибке парсинга
  const text = await response.text();
  const isClientError = response.status >= 400 && response.status < 500;
  
  // Если ответ пустой
  if (!text || text.trim() === '') {
    if (!response.ok) {
      const isCritical = response.status >= 500;
      return {
        success: false,
        error: true,
        code: isClientError ? 'EMPTY_RESPONSE' : 'SERVER_ERROR',
        message: `Пустой ответ от сервера (${response.status})`,
        isCritical: isCritical,
      };
    }
    return {
      success: true,
      data: {} as T,
    };
  }
  
  // Проверяем, является ли ответ HTML (502 Bad Gateway, nginx ошибки и т.д.)
  const isHtmlError = text.trim().startsWith('<html') || 
                      text.trim().startsWith('<!DOCTYPE') ||
                      text.includes('<title>') ||
                      (response.status >= 500 && text.includes('Bad Gateway'));
  
  if (isHtmlError) {
    // Это критическая ошибка сервера (502, 500 и т.д.)
    return {
      success: false,
      error: true,
      code: 'CRITICAL_SERVER_ERROR',
      message: `Критическая ошибка сервера (${response.status})`,
      isCritical: true,
    };
  }

  // Пытаемся распарсить JSON
  let data: any;
  try {
    data = JSON.parse(text);
  } catch (parseError) {
    // Ошибка парсинга JSON - это может быть ошибка десериализации на бэкенде
    // Для ошибок 400 (Bad Request) это обычно ошибка клиента, не нужно retry
    const errorMessage = text.length > 200 
      ? `Ошибка десериализации: ${text.substring(0, 200)}...`
      : `Ошибка десериализации: ${text}`;
    
    // Если это серверная ошибка (500+) и не JSON - это критическая ошибка
    const isCritical = response.status >= 500;
    
    return {
      success: false,
      error: true,
      code: isCritical ? 'CRITICAL_SERVER_ERROR' : (isClientError ? 'PARSE_ERROR' : 'SERVER_ERROR'),
      message: errorMessage,
      isCritical: isCritical,
    };
  }
  
  if (!response.ok) {
    const isCritical = response.status >= 500;
    
    // Если ответ содержит структуру ошибки
    if (data.error && data.code) {
      return {
        success: false,
        error: true,
        code: data.code,
        message: data.message || 'Произошла ошибка',
        isCritical: isCritical,
      };
    }
    
    // Если структура ошибки нестандартная
    return {
      success: false,
      error: true,
      code: `HTTP_${response.status}`,
      message: data.message || data.error || text.substring(0, 200) || `Ошибка ${response.status}`,
      isCritical: isCritical,
    };
  }
  
  // Успешный ответ
  if (data.success === false) {
    // Иногда успешный HTTP статус, но success: false
    return {
      success: false,
      error: true,
      code: data.code || 'UNKNOWN_ERROR',
      message: data.message || 'Произошла ошибка',
    };
  }
  
  return {
    success: true,
    data: data.data || data,
  };
}

/**
 * Создать ApiError из ответа
 */
export function createApiError(
  response: ApiErrorResponse,
  statusCode: number
): ApiError {
  const status = getStatusCodeFromErrorCode(response.code);
  return new ApiError(
    response.code,
    response.message,
    status || statusCode,
    response,
    response.isCritical
  );
}

/**
 * Обработка сетевых ошибок
 */
export function handleNetworkError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return new ApiError(
      'NETWORK_ERROR',
      'Проблема с соединением. Проверьте интернет-соединение.',
      0,
      error
    );
  }
  
  if (error instanceof Error) {
    return new ApiError(
      'UNKNOWN_ERROR',
      error.message || 'Произошла неизвестная ошибка',
      500,
      error
    );
  }
  
  return new ApiError(
    'UNKNOWN_ERROR',
    'Произошла неизвестная ошибка',
    500,
    error
  );
}

