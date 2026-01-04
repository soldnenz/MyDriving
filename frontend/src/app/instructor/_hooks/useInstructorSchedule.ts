import { useState, useEffect, useCallback } from 'react';
import { getInstructorSchedule, moveBooking, blockTime } from '../_lib/api';
import { BookingRow, Block, TimeSlot } from '../_types/schedule';
import { useTranslation } from 'react-i18next';

interface UseInstructorScheduleParams {
  view?: 'week' | 'month';
  fromDate?: string;
  toDate?: string;
  locationId?: string;
  gearbox?: 'AT' | 'MT';
  status?: string;
}

interface UseInstructorScheduleReturn {
  bookings: BookingRow[];
  blocks: Block[];
  isLoading: boolean;
  error: string | null;
  moveSlot: (bookingId: string, newDate: string, newTime: string) => Promise<boolean>;
  blockTimeSlot: (params: {dateFrom: string; dateTo: string; locationId?: string}) => Promise<boolean>;
  refreshSchedule: () => Promise<void>;
}

export default function useInstructorSchedule({
  view = 'week',
  fromDate,
  toDate,
  locationId,
  gearbox,
  status
}: UseInstructorScheduleParams = {}): UseInstructorScheduleReturn {
  const { t } = useTranslation();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Function to fetch instructor schedule
  const fetchSchedule = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Calculate default dates if not provided
      const today = new Date();
      
      let from = fromDate;
      let to = toDate;
      
      if (!from) {
        if (view === 'week') {
          // Start from current week's Monday
          const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, ...
          const startDate = new Date(today);
          const diff = currentDay === 0 ? -6 : 1 - currentDay; // If Sunday, go back to previous Monday
          startDate.setDate(today.getDate() + diff);
          from = startDate.toISOString().split('T')[0];
        } else {
          // Start from current month's first day
          const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          from = startDate.toISOString().split('T')[0];
        }
      }
      
      if (!to) {
        if (view === 'week') {
          // End on current week's Sunday
          const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, ...
          const endDate = new Date(today);
          const diff = currentDay === 0 ? 0 : 7 - currentDay;
          endDate.setDate(today.getDate() + diff);
          to = endDate.toISOString().split('T')[0];
        } else {
          // End on current month's last day
          const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          to = endDate.toISOString().split('T')[0];
        }
      }
      
      const response = await getInstructorSchedule({
        view,
        from,
        to,
        locationId,
        gearbox,
        status
      });
      
      setBookings(response.bookings);
      setBlocks(response.blocks);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
    } finally {
      setIsLoading(false);
    }
  }, [view, fromDate, toDate, locationId, gearbox, status, t]);
  
  // Initial fetch
  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);
  
  // Function to move a booking to a new date/time
  const moveSlot = async (bookingId: string, newDate: string, newTime: string) => {
    try {
      await moveBooking(bookingId, newDate, newTime);
      await fetchSchedule();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
      return false;
    }
  };
  
  // Function to block time
  const blockTimeSlot = async (params: {dateFrom: string; dateTo: string; locationId?: string}) => {
    try {
      await blockTime(params);
      await fetchSchedule();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
      return false;
    }
  };
  
  return {
    bookings,
    blocks,
    isLoading,
    error,
    moveSlot,
    blockTimeSlot,
    refreshSchedule: fetchSchedule
  };
}
