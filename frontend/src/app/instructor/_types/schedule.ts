import { Location } from './user';
import { Student } from './request';

export type BookingStatus = 'requested' | 'approved' | 'done' | 'cancelled' | 'no_show' | 'late_cancel';

export interface BookingRow {
  id: string;
  start: string;  // ISO date string
  end: string;    // ISO date string
  status: BookingStatus;
  student: Student;
  gearbox: 'AT' | 'MT';
  location: Location;
  price?: number;         // Only for single
  packageName?: string;   // If from package
  comment?: string;       // Optional comments from instructor
}

export interface Block {
  id: string;
  start: string;  // ISO date string
  end: string;    // ISO date string
  location?: Location;
  reason?: string;
}

export interface TimeSlot {
  start: string;  // ISO date string
  end: string;    // ISO date string
  booking?: BookingRow;
  block?: Block;
  isAvailable: boolean;
}
