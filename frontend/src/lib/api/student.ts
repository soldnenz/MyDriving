/**
 * Student API
 * API функции для студентов (курсантов)
 */

import { apiClient } from './client';
import { ApiResponse } from './errors';

// Types
export interface StudentOverview {
  package: StudentPackage | null;
  next_booking: Booking | null;
  upcoming: Booking[];
}

export interface Booking {
  id: string;
  student_id: string;
  instructor_id: string;
  school_id: string;
  location_id: string;
  package_id: string | null;
  student_package_id: string | null;
  status: BookingStatus;
  gearbox: 'AT' | 'MT';
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  price: number | null;
  rating: number | null;
  comment: string | null;
  cancellation_reason: string | null;
  reschedule_from_booking_id: string | null;
  reschedule_proposed_start: string | null; // ISO 8601
  reschedule_proposed_end: string | null; // ISO 8601
  reschedule_deadline: string | null; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export type BookingStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'reschedule_requested' 
  | 'reschedule_pending' 
  | 'completed' 
  | 'cancelled' 
  | 'no_show' 
  | 'late_cancel' 
  | 'expired';

export interface StudentPackage {
  id: string;
  student_id: string;
  package_id: string;
  lessons_total: number;
  lessons_used: number;
  lessons_remaining: number;
  valid_until: string; // ISO date
  purchased_at: string; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface CreateBookingRequest {
  instructor_id: string;
  school_id?: string | null;
  location_id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  gearbox: 'AT' | 'MT';
  type_: 'single' | 'package';
  package_id?: string | null;
}

export interface CreateBookingResponse {
  booking_id: string;
  status: 'pending' | 'confirmed';
}

export interface CancelBookingRequest {
  reason?: string | null;
}

export interface RescheduleBookingRequest {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export interface ConfirmRescheduleRequest {
  confirm: boolean;
}

export interface StudentProfile {
  id: string;
  phone: string;
  email: string | null;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  avatar_url: string | null;
  role: 'student';
  schools: null;
}

export interface UpdateProfileRequest {
  first_name?: string | null;
  last_name?: string | null;
  middle_name?: string | null;
  email?: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type_: string;
  is_read: boolean;
  related_booking_id: string | null;
  created_at: string; // ISO 8601
}

export interface UnreadCountResponse {
  count: number;
}

export interface GetBookingsParams {
  status?: 'upcoming' | 'past' | 'confirmed' | 'pending' | 'completed' | 'cancelled';
  date_from?: string; // ISO 8601
  date_to?: string; // ISO 8601
}

/**
 * Получить обзор студента (пакет, ближайшее бронирование, предстоящие занятия)
 */
export async function getOverview(): Promise<ApiResponse<StudentOverview>> {
  return apiClient.get<StudentOverview>('/student/overview');
}

/**
 * Получить список бронирований студента
 */
export async function getBookings(
  params?: GetBookingsParams
): Promise<ApiResponse<Booking[]>> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append('status', params.status);
  if (params?.date_from) queryParams.append('date_from', params.date_from);
  if (params?.date_to) queryParams.append('date_to', params.date_to);
  
  const queryString = queryParams.toString();
  const url = `/student/bookings${queryString ? `?${queryString}` : ''}`;
  
  return apiClient.get<Booking[]>(url);
}

/**
 * Создать новое бронирование
 */
export async function createBooking(
  data: CreateBookingRequest
): Promise<ApiResponse<CreateBookingResponse>> {
  return apiClient.post<CreateBookingResponse>('/student/bookings', data);
}

/**
 * Отменить бронирование
 */
export async function cancelBooking(
  bookingId: string,
  reason?: string | null
): Promise<ApiResponse<{ message: string }>> {
  return apiClient.post<{ message: string }>(
    `/student/bookings/${bookingId}/cancel`,
    { reason: reason || null }
  );
}

/**
 * Перенести бронирование на другое время
 */
export async function rescheduleBooking(
  bookingId: string,
  date: string, // YYYY-MM-DD
  time: string // HH:MM
): Promise<ApiResponse<CreateBookingResponse>> {
  return apiClient.post<CreateBookingResponse>(
    `/student/bookings/${bookingId}/reschedule`,
    { date, time }
  );
}

/**
 * Подтвердить или отклонить перенос бронирования
 */
export async function confirmReschedule(
  bookingId: string,
  confirm: boolean
): Promise<ApiResponse<{ message: string }>> {
  return apiClient.post<{ message: string }>(
    `/student/bookings/${bookingId}/confirm-reschedule`,
    { confirm }
  );
}

/**
 * Получить профиль студента
 */
export async function getProfile(): Promise<ApiResponse<StudentProfile>> {
  return apiClient.get<StudentProfile>('/student/profile');
}

/**
 * Обновить профиль студента
 * Примечание: По политике безопасности изменение профиля запрещено после регистрации
 */
export async function updateProfile(
  data: UpdateProfileRequest
): Promise<ApiResponse<StudentProfile>> {
  return apiClient.patch<StudentProfile>('/student/profile', data);
}

/**
 * Получить список уведомлений студента
 */
export async function getNotifications(): Promise<ApiResponse<Notification[]>> {
  return apiClient.get<Notification[]>('/student/notifications');
}

/**
 * Отметить все уведомления как прочитанные
 */
export async function markNotificationsAsRead(): Promise<ApiResponse<{ message: string }>> {
  return apiClient.post<{ message: string }>('/student/notifications/mark-all-read');
}

/**
 * Получить количество непрочитанных уведомлений
 */
export async function getUnreadNotificationsCount(): Promise<ApiResponse<UnreadCountResponse>> {
  return apiClient.get<UnreadCountResponse>('/student/notifications/unread-count');
}

