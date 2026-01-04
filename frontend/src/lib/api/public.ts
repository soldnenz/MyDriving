/**
 * Public API
 * Публичные API функции (не требуют аутентификации)
 */

import { apiClient } from './client';
import { ApiResponse } from './errors';

// Types
export type GearboxType = 'AT' | 'MT';

export interface School {
  id: string;
  name: string;
  bin: string | null;
  phone: string;
  logo_url: string | null;
  is_active: boolean;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface Package {
  id: string;
  school_id: string;
  name: string;
  lessons_count: number;
  valid_days: number;
  price: number;
  gearbox: GearboxType;
  max_booking_days: number;
  is_active: boolean;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface PriceRange {
  min: number;
  max: number;
}

export interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  avatar_url: string | null;
}

export interface Location {
  id: string;
  name: string;
  address: string;
  city_id: string;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface InstructorAvailability {
  instructor: Instructor;
  location: Location;
  price_single: number;
  slots: string[]; // Array of time strings in "HH:MM" format
}

export interface City {
  id: string;
  name_ru: string;
  name_en: string;
  name_kz: string;
  timezone: string;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface GetPackagesParams {
  school_id?: string;
  gearbox?: GearboxType;
}

export interface GetPricingRangeParams {
  school_id?: string;
  gearbox?: GearboxType;
}

export interface GetAvailabilityParams {
  school_id?: string;
  gearbox: GearboxType;
  date: string; // YYYY-MM-DD
}

export interface GetLocationsParams {
  city_id?: string;
}

/**
 * Получить варианты типов КПП
 */
export async function getGearboxOptions(): Promise<ApiResponse<GearboxType[]>> {
  return apiClient.get<GearboxType[]>('/public/gearbox-options', {
    skipAuth: true,
  });
}

/**
 * Получить список активных автошкол
 */
export async function getSchools(): Promise<ApiResponse<School[]>> {
  return apiClient.get<School[]>('/public/schools', {
    skipAuth: true,
  });
}

/**
 * Получить список пакетов уроков
 */
export async function getPackages(
  params?: GetPackagesParams
): Promise<ApiResponse<Package[]>> {
  const queryParams = new URLSearchParams();
  if (params?.school_id) queryParams.append('school_id', params.school_id);
  if (params?.gearbox) queryParams.append('gearbox', params.gearbox);
  
  const queryString = queryParams.toString();
  const url = `/public/packages${queryString ? `?${queryString}` : ''}`;
  
  return apiClient.get<Package[]>(url, {
    skipAuth: true,
  });
}

/**
 * Получить диапазон цен
 */
export async function getPricingRange(
  params?: GetPricingRangeParams
): Promise<ApiResponse<PriceRange>> {
  const queryParams = new URLSearchParams();
  if (params?.school_id) queryParams.append('school_id', params.school_id);
  if (params?.gearbox) queryParams.append('gearbox', params.gearbox);
  
  const queryString = queryParams.toString();
  const url = `/public/pricing-range${queryString ? `?${queryString}` : ''}`;
  
  return apiClient.get<PriceRange>(url, {
    skipAuth: true,
  });
}

/**
 * Получить доступность инструкторов на указанную дату
 */
export async function getAvailability(
  params: GetAvailabilityParams
): Promise<ApiResponse<InstructorAvailability[]>> {
  const queryParams = new URLSearchParams();
  queryParams.append('gearbox', params.gearbox);
  queryParams.append('date', params.date);
  if (params.school_id) queryParams.append('school_id', params.school_id);
  
  const url = `/public/availability?${queryParams.toString()}`;
  
  return apiClient.get<InstructorAvailability[]>(url, {
    skipAuth: true,
  });
}

/**
 * Получить список городов
 */
export async function getCities(): Promise<ApiResponse<City[]>> {
  return apiClient.get<City[]>('/public/cities', {
    skipAuth: true,
  });
}

/**
 * Получить список локаций (автодромов)
 */
export async function getLocations(
  params?: GetLocationsParams
): Promise<ApiResponse<Location[]>> {
  const queryParams = new URLSearchParams();
  if (params?.city_id) queryParams.append('city_id', params.city_id);
  
  const queryString = queryParams.toString();
  const url = `/public/locations${queryString ? `?${queryString}` : ''}`;
  
  return apiClient.get<Location[]>(url, {
    skipAuth: true,
  });
}

