import { Location } from './user';

export interface RRule {
  id: string;
  byWeekday: number[];  // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  timeFrom: string;     // HH:MM format
  timeTo: string;       // HH:MM format
  dtStart: string;      // YYYY-MM-DD format
  dtEnd?: string;       // YYYY-MM-DD format, optional (can be ongoing)
  location?: Location;  // Optional location
}

export interface Exception {
  id: string;
  dateFrom: string;     // YYYY-MM-DD format
  dateTo: string;       // YYYY-MM-DD format
  reason?: string;      // Optional reason
}
