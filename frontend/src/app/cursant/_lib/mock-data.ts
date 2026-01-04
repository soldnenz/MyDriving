import type { Booking, BookingStatus, Instructor, InstructorAvailability } from '../_types/booking';
import type { Package, PriceRange, StudentPackage } from '../_types/package';
import type { GearboxType, School, User } from '../_types/user';

// Mock user data
export const mockUser: User = {
  id: 'user-1',
  firstName: 'Айдар',
  lastName: 'Бекетов',
  middleName: 'Сериккызы',
  phone: '+7 (707) 123-45-67',
  email: 'aidar@example.com',
  schoolId: 'school-1',
  schoolName: 'Автошкола "Драйв"',
  preferredGearbox: 'AT',
  avatar: undefined,
  createdAt: '2023-09-15T10:00:00Z',
  updatedAt: '2023-10-01T14:30:00Z'
};

// Mock schools
export const mockSchools: School[] = [
  {
    id: 'school-1',
    name: 'Автошкола "Драйв"',
    address: 'г. Алматы, ул. Сатпаева 35/37',
    logo: undefined,
    isActive: true
  },
  {
    id: 'school-2',
    name: 'Автошкола "Мастер"',
    address: 'г. Алматы, ул. Абая 150',
    logo: undefined,
    isActive: true
  },
  {
    id: 'school-3',
    name: 'Автошкола "Профи"',
    address: 'г. Алматы, ул. Жандосова 58',
    logo: undefined,
    isActive: true
  }
];

// Mock packages
export const mockPackages: Package[] = [
  {
    id: 'package-1',
    name: 'Базовый',
    lessons: 10,
    validDays: 60,
    price: 50000,
    schoolId: 'school-1',
    gearbox: 'AT',
    policy: {
      cancelHours: 24
    }
  },
  {
    id: 'package-2',
    name: 'Стандарт',
    lessons: 15,
    validDays: 90,
    price: 70000,
    schoolId: 'school-1',
    gearbox: 'AT',
    policy: {
      cancelHours: 24
    }
  },
  {
    id: 'package-3',
    name: 'Премиум',
    lessons: 20,
    validDays: 120,
    price: 90000,
    schoolId: 'school-1',
    gearbox: 'AT',
    policy: {
      cancelHours: 24
    }
  },
  {
    id: 'package-4',
    name: 'Базовый (МКПП)',
    lessons: 12,
    validDays: 60,
    price: 60000,
    schoolId: 'school-1',
    gearbox: 'MT',
    policy: {
      cancelHours: 24
    }
  }
];

// Mock student package
export const mockStudentPackage: StudentPackage = {
  id: 'student-package-1',
  packageId: 'package-2',
  name: 'Стандарт',
  total: 15,
  used: 8,
  remaining: 7,
  validUntil: '2023-12-15T00:00:00Z',
  schoolId: 'school-1',
  schoolName: 'Автошкола "Драйв"'
};

// Mock instructors
export const mockInstructors: Instructor[] = [
  {
    id: 'instructor-1',
    name: 'Нурлан Абдулов',
    firstName: 'Нурлан',
    lastName: 'Абдулов',
    gearbox: 'AT',
    rating: 4.8
  },
  {
    id: 'instructor-2',
    name: 'Ержан Байсултанов',
    firstName: 'Ержан',
    lastName: 'Байсултанов',
    gearbox: 'MT',
    rating: 4.9
  },
  {
    id: 'instructor-3',
    name: 'Айгуль Саматова',
    firstName: 'Айгуль',
    lastName: 'Саматова',
    gearbox: 'AT',
    rating: 4.7
  }
];

// Helper function to create a date string
const createDateString = (daysFromNow: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().split('T')[0];
};

// Mock bookings
export const mockBookings: Booking[] = [
  {
    id: 'booking-1',
    instructorId: 'instructor-1',
    instructorName: 'Нурлан А.',
    date: createDateString(1),
    time: '10:00',
    duration: 60,
    status: 'approved',
    gearbox: 'AT',
    packageId: 'package-2',
    schoolId: 'school-1',
    schoolName: 'Автошкола "Драйв"',
    address: 'г. Алматы, ул. Сатпаева 35/37',
    createdAt: '2023-10-15T10:00:00Z',
    updatedAt: '2023-10-15T10:30:00Z'
  },
  {
    id: 'booking-2',
    instructorId: 'instructor-2',
    instructorName: 'Ержан Б.',
    date: createDateString(3),
    time: '15:00',
    duration: 60,
    status: 'pending',
    gearbox: 'MT',
    price: 7000,
    schoolId: 'school-1',
    schoolName: 'Автошкола "Драйв"',
    address: 'г. Алматы, ул. Сатпаева 35/37',
    createdAt: '2023-10-16T11:00:00Z',
    updatedAt: '2023-10-16T11:00:00Z'
  },
  {
    id: 'booking-3',
    instructorId: 'instructor-1',
    instructorName: 'Нурлан А.',
    date: createDateString(7),
    time: '12:00',
    duration: 60,
    status: 'pending',
    gearbox: 'AT',
    packageId: 'package-2',
    schoolId: 'school-1',
    schoolName: 'Автошкола "Драйв"',
    address: 'г. Алматы, ул. Сатпаева 35/37',
    createdAt: '2023-10-18T09:00:00Z',
    updatedAt: '2023-10-18T09:00:00Z'
  },
  {
    id: 'booking-4',
    instructorId: 'instructor-3',
    instructorName: 'Айгуль С.',
    date: createDateString(-5),
    time: '14:00',
    duration: 60,
    status: 'cancelled',
    gearbox: 'AT',
    packageId: 'package-2',
    schoolId: 'school-1',
    schoolName: 'Автошкола "Драйв"',
    address: 'г. Алматы, ул. Сатпаева 35/37',
    createdAt: '2023-10-10T08:00:00Z',
    updatedAt: '2023-10-10T16:00:00Z'
  }
];

// Mock upcoming bookings
export const mockUpcomingBookings = mockBookings.filter(
  booking => new Date(`${booking.date}T${booking.time}`) > new Date() && booking.status !== 'cancelled'
);

// Mock past bookings
export const mockPastBookings = mockBookings.filter(
  booking => new Date(`${booking.date}T${booking.time}`) < new Date() || booking.status === 'cancelled'
);

// Mock availability
export const mockAvailability = (date: string): InstructorAvailability[] => {
  return [
    {
      instructor: mockInstructors[0],
      priceSingle: 8000,
      slots: ['09:00', '10:00', '13:00', '14:00', '15:00']
    },
    {
      instructor: mockInstructors[1],
      priceSingle: 7000,
      slots: ['11:00', '12:00', '16:00', '17:00']
    },
    {
      instructor: mockInstructors[2],
      priceSingle: 7500,
      slots: ['10:00', '11:00', '14:00', '16:00', '17:00']
    }
  ];
};

// Mock price range
export const mockPriceRange: PriceRange = {
  min: 7000,
  max: 8000
};

// Mock notifications
export const mockNotifications = [
  {
    id: 'notif-1',
    type: 'booking_confirmed',
    title: 'Подтверждена запись',
    description: `${createDateString(1)}, 10:00 — Нурлан А.`,
    createdAt: new Date().toISOString(),
    read: false,
    bookingId: 'booking-1'
  },
  {
    id: 'notif-2',
    type: 'booking_requested',
    title: 'Заявка отправлена',
    description: `${createDateString(3)}, 15:00 — Ержан Б.`,
    createdAt: new Date(Date.now() - 30 * 60000).toISOString(),
    read: false,
    bookingId: 'booking-2'
  },
  {
    id: 'notif-3',
    type: 'booking_cancelled',
    title: 'Отменена запись',
    description: `${createDateString(-5)}, 14:00 — Айгуль С.`,
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(),
    read: true,
    bookingId: 'booking-4'
  }
];

// Mock API functions using the mock data
export const mockApi = {
  // Student overview
  getStudentOverview: async () => {
    return {
      package: mockStudentPackage,
      nextBooking: mockUpcomingBookings[0],
      upcoming: mockUpcomingBookings
    };
  },

  // Public endpoints
  getGearboxOptions: async () => {
    return ['AT', 'MT'] as GearboxType[];
  },

  getSchools: async () => {
    return mockSchools;
  },

  getPricingRange: async (schoolId?: string, gearbox?: GearboxType) => {
    return mockPriceRange;
  },

  getPackages: async (schoolId?: string, gearbox?: GearboxType) => {
    if (gearbox) {
      return mockPackages.filter(p => p.gearbox === gearbox);
    }
    return mockPackages;
  },

  getAvailability: async (schoolId?: string, gearbox?: GearboxType, date?: string) => {
    return mockAvailability(date || createDateString(1));
  },

  // Student bookings
  createBooking: async (booking: any) => {
    return {
      booking_id: 'new-booking-id',
      status: 'pending' as BookingStatus
    };
  },

  cancelBooking: async (bookingId: string) => {
    return { ok: true };
  },

  // User profile
  getUserProfile: async () => {
    return mockUser;
  },

  updateUserProfile: async (data: Partial<User>) => {
    return { ...mockUser, ...data };
  },

  // Notifications
  getNotifications: async () => {
    return mockNotifications;
  },

  markNotificationsAsRead: async () => {
    return { ok: true };
  }
};
