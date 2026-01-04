/**
 * Utility functions for data mapping and formatting
 * Утилиты для преобразования данных API в формат компонентов
 */

import { Booking, BookingDisplay } from '../_types/booking';
import { StudentPackage, StudentPackageDisplay } from '../_types/package';
import { User, UserDisplay } from '../_types/user';
import { School, SchoolDisplay } from '../_types/user';
import { Package, PackageDisplay } from '../_types/package';

/**
 * Преобразовать ISO DateTime в дату и время
 */
export function parseDateTime(isoString: string): { date: string; time: string } {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}

/**
 * Вычислить длительность в минутах из start_time и end_time
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const start = new Date(startTime);
  const end = new Date(endTime);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60));
}

/**
 * Преобразовать Booking из API в BookingDisplay для компонентов
 */
export function mapBookingToDisplay(booking: Booking, instructorName?: string): BookingDisplay {
  const { date, time } = parseDateTime(booking.start_time);
  const duration = calculateDuration(booking.start_time, booking.end_time);
  
  return {
    id: booking.id,
    instructorId: booking.instructor_id,
    instructorName: instructorName || 'Инструктор',
    date,
    time,
    duration,
    status: booking.status,
    gearbox: booking.gearbox,
    price: booking.price,
    packageId: booking.package_id || undefined,
    schoolId: booking.school_id,
    createdAt: booking.created_at,
    updatedAt: booking.updated_at,
  };
}

/**
 * Преобразовать StudentPackage из API в StudentPackageDisplay
 */
export function mapStudentPackageToDisplay(
  studentPackage: StudentPackage,
  packageName?: string
): StudentPackageDisplay {
  return {
    id: studentPackage.id,
    packageId: studentPackage.package_id,
    name: packageName || 'Пакет уроков',
    total: studentPackage.lessons_total,
    used: studentPackage.lessons_used,
    remaining: studentPackage.lessons_remaining,
    validUntil: studentPackage.valid_until,
  };
}

/**
 * Преобразовать User из API в UserDisplay
 */
export function mapUserToDisplay(user: User): UserDisplay {
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    middleName: user.middle_name || undefined,
    phone: user.phone,
    email: user.email || undefined,
    avatar: user.avatar_url || undefined,
    preferredGearbox: 'AT', // Default, can be updated if API provides this
    createdAt: new Date().toISOString(), // API doesn't provide this
    updatedAt: new Date().toISOString(), // API doesn't provide this
  };
}

/**
 * Преобразовать School из API в SchoolDisplay
 */
export function mapSchoolToDisplay(school: School): SchoolDisplay {
  return {
    id: school.id,
    name: school.name,
    logo: school.logo_url || undefined,
    isActive: school.is_active,
  };
}

/**
 * Преобразовать Package из API в PackageDisplay
 */
export function mapPackageToDisplay(package_: Package): PackageDisplay {
  return {
    id: package_.id,
    name: package_.name,
    lessons: package_.lessons_count,
    validDays: package_.valid_days,
    price: package_.price,
    schoolId: package_.school_id,
    gearbox: package_.gearbox,
    policy: {
      cancelHours: 24, // Default, can be updated if API provides this
    },
  };
}

/**
 * Форматировать дату для отображения
 */
export function formatDate(dateString: string, locale: string = 'ru'): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(locale === 'kz' ? 'kk-KZ' : 'ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Форматировать время для отображения
 */
export function formatTime(timeString: string): string {
  // timeString is in "HH:MM" format
  return timeString;
}

/**
 * Форматировать дату и время для отображения
 */
export function formatDateTime(isoString: string, locale: string = 'ru'): string {
  const { date, time } = parseDateTime(isoString);
  const formattedDate = formatDate(date, locale);
  return `${formattedDate} в ${time}`;
}

/**
 * Получить локализованное название статуса бронирования
 */
export function getBookingStatusLabel(status: Booking['status'], t: (key: string) => string): string {
  const statusKey = `booking.status.${status}`;
  const label = t(statusKey);
  // Если локализация не найдена, возвращаем ключ
  return label !== statusKey ? label : status;
}

