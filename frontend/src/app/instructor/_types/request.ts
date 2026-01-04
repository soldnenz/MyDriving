import { Location } from './user';

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'proposed';
export type RequestType = 'single' | 'package';

export interface Student {
  id: string;
  name: string;
  phone?: string;
  avatar?: string | null;
}

export interface RequestRow {
  id: string;
  start: string;  // ISO date string
  end: string;    // ISO date string
  status: RequestStatus;
  student: Student;
  gearbox: 'AT' | 'MT';
  location: Location;
  price?: number;       // Only for single
  packageName?: string; // If from package
  type: RequestType;    // 'single' or 'package'
  responseDeadline: string; // ISO date string
  isSeries?: boolean;   // True if this is a request for multiple lessons in a package
  seriesDates?: string[]; // ISO date strings for series bookings
}
