/**
 * Authentication API
 * API функции для аутентификации
 */

import { apiClient, setAuthToken, clearAuthToken } from './client';
import { ApiResponse } from './errors';

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface RegisterRequest {
  phone: string;
  email?: string | null;
  password: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  iin?: string | null;
}

export interface User {
  id: string;
  phone: string;
  email: string | null;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  avatar_url: string | null;
  role: 'student' | 'instructor' | 'school_admin' | 'system_admin' | 'tech_admin' | 'city_manager' | 'school_manager';
  schools?: Array<{
    id: string;
    name: string;
    is_primary: boolean;
  }> | null;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  token: string;
  user: User;
}

export interface LogoutResponse {
  message: string;
}

/**
 * Вход в систему
 */
export async function login(
  credentials: LoginRequest
): Promise<ApiResponse<LoginResponse>> {
  const response = await apiClient.post<LoginResponse>(
    '/auth/login',
    credentials,
    { skipAuth: true }
  );

  if (response.success) {
    // Сохраняем токен
    setAuthToken(response.data.token);
    // Сохраняем информацию о пользователе
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
  }

  return response;
}

/**
 * Регистрация нового пользователя
 * После успешной регистрации автоматически сохраняет токен для входа
 */
export async function register(
  data: RegisterRequest
): Promise<ApiResponse<RegisterResponse>> {
  const response = await apiClient.post<RegisterResponse>('/auth/register', data, {
    skipAuth: true,
  });

  if (response.success) {
    // Сохраняем токен для автоматического входа
    setAuthToken(response.data.token);
    // Сохраняем информацию о пользователе
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
  }

  return response;
}

/**
 * Выход из системы
 * Отзывает токен на бэкенде и очищает токен на фронтенде
 */
export async function logout(): Promise<ApiResponse<LogoutResponse>> {
  try {
    // Вызываем эндпоинт logout на бэкенде для отзыва токена
    const response = await apiClient.post<LogoutResponse>('/auth/logout');
    
    // Очищаем токен на фронтенде в любом случае
    clearAuthToken();
    // Очищаем информацию о пользователе
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user');
    }
    
    return response;
  } catch (error) {
    // Даже если запрос не удался, очищаем токен на фронтенде
    clearAuthToken();
    // Очищаем информацию о пользователе
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user');
    }
    throw error;
  }
}

/**
 * Проверить существование и валидность телефона
 */
export interface CheckPhoneRequest {
  phone: string;
}

export interface CheckPhoneResponse {
  exists: boolean;
  valid: boolean;
  message?: string;
}

export async function checkPhone(
  phone: string
): Promise<ApiResponse<CheckPhoneResponse>> {
  const response = await apiClient.post<CheckPhoneResponse>(
    '/auth/check-phone',
    { phone },
    { skipAuth: true }
  );
  return response;
}

/**
 * Проверить, авторизован ли пользователь
 */
export function isAuthenticated(): boolean {
  return !!localStorage.getItem('auth_token');
}

