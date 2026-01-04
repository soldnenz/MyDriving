/**
 * System Admin API
 * API функции для системных администраторов
 */

import { apiClient } from './client';
import { ApiResponse } from './errors';

// Types
export interface School {
  id: string;
  name: string;
  bin: string | null;
  phone: string;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSchoolRequest {
  name: string;
  bin?: string | null;
  phone: string;
  admin_iin: string;
  admin_phone: string;
  city_ids: string[];
}

export interface City {
  id: string;
  name_ru: string;
  name_en: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCityRequest {
  name_ru: string;
  name_en: string;
  name_kz: string;
  timezone: string;
}

export interface Location {
  id: string;
  name: string;
  address: string;
  city_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLocationRequest {
  name: string;
  address: string;
  city_id: string;
}


/**
 * Создание новой автошколы
 */
export async function createSchool(
  data: CreateSchoolRequest
): Promise<ApiResponse<School>> {
  return apiClient.post<School>('/admin/system/schools', data);
}

/**
 * Получение списка всех автошкол
 */
export async function getSchools(): Promise<ApiResponse<School[]>> {
  return apiClient.get<School[]>('/admin/schools');
}

/**
 * Создание нового города
 */
export async function createCity(
  data: CreateCityRequest
): Promise<ApiResponse<City>> {
  return apiClient.post<City>('/admin/system/cities', data);
}

/**
 * Создание нового автодрома (локации)
 */
export async function createLocation(
  data: CreateLocationRequest
): Promise<ApiResponse<Location>> {
  return apiClient.post<Location>('/admin/system/locations', data);
}

/**
 * Интерфейс статистики
 */
export interface Statistics {
  schools: number;
  instructors: number;
  managers: number;
  students: number;
  cities: number;
  locations: number;
}

/**
 * Получение статистики для системного админа
 */
export async function getStatistics(): Promise<ApiResponse<Statistics>> {
  return apiClient.get<Statistics>('/admin/system/statistics');
}

/**
 * Интерфейс системного админа
 */
export interface SystemAdmin {
  id: string;
  phone: string;
  email: string | null;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  iin: string | null;
  avatar_url: string | null;
  role: 'system_admin';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Запрос на создание системного админа
 */
export interface CreateSystemAdminRequest {
  phone: string;
  email: string; // Обязательное поле
  iin: string; // Обязательное поле
  // Убрано: password, first_name, last_name, middle_name
}

/**
 * Запрос на проверку пользователя для повышения роли
 */
export interface CheckUserForPromotionRequest {
  phone: string;
  email: string;
}

/**
 * Ответ на проверку пользователя для повышения роли
 */
export interface CheckUserForPromotionResponse {
  found: boolean;
  can_promote: boolean;
  error?: string;
  error_code?: string;
  user?: {
    id: string;
    phone: string;
    email: string | null;
    first_name: string;
    last_name: string;
    middle_name: string | null;
    iin: string | null;
    role: string;
  };
}

/**
 * Создание нового системного админа (только для tech_admin)
 */
export async function createSystemAdmin(
  data: CreateSystemAdminRequest
): Promise<ApiResponse<{ user_id: string }>> {
  return apiClient.post<{ user_id: string }>('/admin/system/admins', data);
}

/**
 * Получение списка системных админов (только для tech_admin)
 */
export async function getSystemAdmins(): Promise<ApiResponse<SystemAdmin[]>> {
  return apiClient.get<SystemAdmin[]>('/admin/system/admins');
}

/**
 * Проверка пользователя для повышения роли до system_admin
 */
export async function checkUserForPromotion(
  data: CheckUserForPromotionRequest
): Promise<ApiResponse<CheckUserForPromotionResponse>> {
  return apiClient.post<CheckUserForPromotionResponse>('/admin/system/admins/check', data);
}

