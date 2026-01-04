export type GearboxType = 'AT' | 'MT'; // AT - АКПП, MT - МКПП

// User from API (StudentProfile)
export interface User {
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

// Legacy interface for backward compatibility
export interface UserDisplay {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  phone: string;
  email?: string;
  schoolId?: string;
  schoolName?: string;
  preferredGearbox: GearboxType;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

// School from public API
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

// Legacy interface for backward compatibility
export interface SchoolDisplay {
  id: string;
  name: string;
  address?: string;
  logo?: string;
  isActive: boolean;
}
