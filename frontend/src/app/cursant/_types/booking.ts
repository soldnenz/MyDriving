import { GearboxType } from './user';

// Booking status from API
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

// Full Booking interface matching API response
export interface Booking {
  id: string;
  student_id: string;
  instructor_id: string;
  school_id: string;
  location_id: string;
  package_id: string | null;
  student_package_id: string | null;
  status: BookingStatus;
  gearbox: GearboxType;
  start_time: string; // ISO 8601 DateTime
  end_time: string; // ISO 8601 DateTime
  price: number | null;
  rating: number | null;
  comment: string | null;
  cancellation_reason: string | null;
  reschedule_from_booking_id: string | null;
  reschedule_proposed_start: string | null; // ISO 8601 DateTime
  reschedule_proposed_end: string | null; // ISO 8601 DateTime
  reschedule_deadline: string | null; // ISO 8601 DateTime
  created_at: string; // ISO 8601 DateTime
  updated_at: string; // ISO 8601 DateTime
}

// Legacy interface for backward compatibility with components
// This will be mapped from API Booking
export interface BookingDisplay {
  id: string;
  instructorId: string;
  instructorName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: number; // In minutes
  status: BookingStatus;
  gearbox: GearboxType;
  price?: number | null;
  packageId?: string | null;
  schoolId?: string;
  schoolName?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

// Instructor interface for availability
export interface Instructor {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  gearbox: GearboxType;
  avatar?: string | null;
  rating?: number;
  locationId?: string;
}

export interface TimeSlot {
  time: string; // Format: "09:00"
  isAvailable: boolean;
}

// InstructorAvailability from public API (raw format)
export interface InstructorAvailabilityApi {
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    middle_name: string | null;
    avatar_url: string | null;
    rating?: number;
    gearbox: GearboxType;
    location_id?: string | null;
  };
  location: {
    id: string;
    name: string;
    address: string;
    city_id: string;
  };
  price_single: number;
  slots: string[]; // Format: ["09:00", "10:00", ...]
}

// InstructorAvailability for components (display format)
export interface InstructorAvailability {
  instructor: Instructor;
  priceSingle: number;
  slots: string[]; // Format: ["09:00", "10:00", ...]
}

// Booking request for creating a booking
export interface BookingRequest {
  schoolId?: string | null;
  gearbox: GearboxType;
  type: 'single' | 'package';
  instructorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  packageId?: string | null;
  locationId: string; // Required for API
}
