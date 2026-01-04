import type { Booking, BookingRequest, BookingStatus, InstructorAvailability } from '../_types/booking';
import type { GearboxType, School, User } from '../_types/user';
import type { Package, PriceRange, StudentPackage } from '../_types/package';

const API_BASE = '/api';

// Generic API fetcher with error handling
async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    // Try to get error message from response
    try {
      const errorData = await res.json();
      throw new Error(errorData.message || `API error: ${res.status}`);
    } catch (e) {
      throw new Error(`API error: ${res.status}`);
    }
  }

  return res.json();
}

interface StudentOverviewResponse {
  package?: StudentPackage;
  nextBooking?: Booking;
  upcoming: Booking[];
}

export const api = {
  // Student overview
  getStudentOverview: () => 
    apiFetch<StudentOverviewResponse>('/student/overview'),

  // Public endpoints (no auth required)
  getGearboxOptions: () => 
    apiFetch<GearboxType[]>('/public/gearbox-options'),

  getSchools: () => 
    apiFetch<School[]>('/public/schools'),

  getPricingRange: (schoolId?: string, gearbox?: GearboxType) => 
    apiFetch<PriceRange>(`/public/pricing-range?school_id=${schoolId || ''}&gearbox=${gearbox || ''}`),

  getPackages: (schoolId?: string, gearbox?: GearboxType) => 
    apiFetch<Package[]>(`/public/packages?school_id=${schoolId || ''}&gearbox=${gearbox || ''}`),

  getAvailability: (schoolId: string | undefined, gearbox: GearboxType, date: string) => 
    apiFetch<InstructorAvailability[]>(`/public/availability?school_id=${schoolId || ''}&gearbox=${gearbox}&date=${date}`),

  // Student bookings
  createBooking: (booking: BookingRequest) => 
    apiFetch<{ booking_id: string, status: BookingStatus }>('/student/bookings', {
      method: 'POST',
      body: JSON.stringify(booking),
    }),

  cancelBooking: (bookingId: string) => 
    apiFetch<{ ok: boolean }>(`/student/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),

  // User profile
  getUserProfile: () => 
    apiFetch<User>('/student/profile'),

  updateUserProfile: (data: Partial<User>) => 
    apiFetch<User>('/student/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Notifications
  getNotifications: () => 
    apiFetch<any[]>('/student/notifications'),

  markNotificationsAsRead: () => 
    apiFetch<{ ok: boolean }>('/student/notifications/mark-all-read', {
      method: 'POST',
    }),
};
