import { GearboxType } from './user';

// Package from public API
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

// Legacy interface for backward compatibility
export interface PackageDisplay {
  id: string;
  name: string;
  lessons: number;
  validDays: number;
  price: number;
  schoolId?: string;
  gearbox: GearboxType;
  policy: {
    cancelHours: number;
  };
}

// StudentPackage from API
export interface StudentPackage {
  id: string;
  student_id: string;
  package_id: string;
  lessons_total: number;
  lessons_used: number;
  lessons_remaining: number;
  valid_until: string; // ISO date (YYYY-MM-DD)
  purchased_at: string; // ISO 8601 DateTime
  created_at: string; // ISO 8601 DateTime
  updated_at: string; // ISO 8601 DateTime
}

// Legacy interface for backward compatibility
export interface StudentPackageDisplay {
  id: string;
  packageId: string;
  name: string;
  total: number;
  used: number;
  remaining: number;
  validUntil: string;
  schoolId?: string;
  schoolName?: string;
}

export interface PriceRange {
  min: number;
  max: number;
}
