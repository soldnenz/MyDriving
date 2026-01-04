'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getOverview, 
  getProfile, 
  cancelBooking as cancelBookingApi, 
  rescheduleBooking as rescheduleBookingApi,
  getBookings
} from '../../../lib/api/student';
import { useErrorHandler } from '../../../lib/api/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';
import { User, UserDisplay } from '../_types/user';
import { Booking, BookingDisplay } from '../_types/booking';
import { StudentPackage, StudentPackageDisplay } from '../_types/package';
import { 
  mapBookingToDisplay, 
  mapStudentPackageToDisplay, 
  mapUserToDisplay 
} from './utils';

// Define the shape of our context
// Using Display types for backward compatibility with components
interface AppContextType {
  user: UserDisplay | null;
  isLoading: boolean;
  error: string | null;
  studentPackage: StudentPackageDisplay | null;
  upcomingBookings: BookingDisplay[];
  pastBookings: BookingDisplay[];
  refreshData: () => Promise<void>;
  cancelBooking: (bookingId: string, reason?: string) => Promise<boolean>;
  rescheduleBooking: (bookingId: string, date: string, time: string) => Promise<boolean>;
}

// Create the context with a default value
const AppContext = createContext<AppContextType>({
  user: null,
  isLoading: true,
  error: null,
  studentPackage: null,
  upcomingBookings: [],
  pastBookings: [],
  refreshData: async () => {},
  cancelBooking: async () => false,
  rescheduleBooking: async () => false,
});

// Create a custom hook to use the context
export const useApp = () => useContext(AppContext);

// Create the provider component
export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDisplay | null>(null);
  const [studentPackage, setStudentPackage] = useState<StudentPackageDisplay | null>(null);
  const [upcomingBookings, setUpcomingBookings] = useState<BookingDisplay[]>([]);
  const [pastBookings, setPastBookings] = useState<BookingDisplay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { handleError } = useErrorHandler();
  const { showError, showSuccess } = useAlert();

  // Fetch all the data needed for the app
  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Get user profile and overview in parallel
      const [profileResponse, overviewResponse] = await Promise.all([
        getProfile(),
        getOverview(),
      ]);
      
      if (profileResponse.success && profileResponse.data) {
        const userDisplay = mapUserToDisplay(profileResponse.data);
        setUser(userDisplay);
      } else if (!profileResponse.success) {
        const errorMessage = handleError(profileResponse as any);
        showError(errorMessage);
        setError(errorMessage);
      }
      
      if (overviewResponse.success && overviewResponse.data) {
        const { package: pkg, upcoming, next_booking } = overviewResponse.data;
        
        // Set package
        if (pkg) {
          const packageDisplay = mapStudentPackageToDisplay(pkg);
          setStudentPackage(packageDisplay);
        } else {
          setStudentPackage(null);
        }
        
        // Map upcoming bookings
        const upcomingDisplay = upcoming.map(booking => mapBookingToDisplay(booking));
        setUpcomingBookings(upcomingDisplay);
        
        // Get past bookings separately
        const pastBookingsResponse = await getBookings({
          status: 'past',
        });
        
        if (pastBookingsResponse.success && pastBookingsResponse.data) {
          const pastDisplay = pastBookingsResponse.data.map(booking => 
            mapBookingToDisplay(booking)
          );
          setPastBookings(pastDisplay);
        }
      } else if (!overviewResponse.success) {
        const errorMessage = handleError(overviewResponse as any);
        showError(errorMessage);
        setError(errorMessage);
      }
      
    } catch (err) {
      const errorMessage = handleError(err);
      showError(errorMessage);
      setError(errorMessage);
      console.error('Error fetching app data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Cancel a booking
  const cancelBooking = async (bookingId: string, reason?: string): Promise<boolean> => {
    try {
      const response = await cancelBookingApi(bookingId, reason);
      
      if (response.success) {
        showSuccess('Бронирование успешно отменено');
        
        // Update local state by removing from upcoming or marking as cancelled
        setUpcomingBookings(prev => 
          prev.filter(booking => booking.id !== bookingId)
        );
        
        // Refresh data to get updated state
        await fetchData();
        
        return true;
      } else {
        const errorMessage = handleError(response as any);
        showError(errorMessage);
        return false;
      }
    } catch (error) {
      const errorMessage = handleError(error);
      showError(errorMessage);
      console.error('Failed to cancel booking:', error);
      return false;
    }
  };

  // Reschedule a booking
  const rescheduleBooking = async (bookingId: string, date: string, time: string): Promise<boolean> => {
    try {
      const response = await rescheduleBookingApi(bookingId, date, time);
      
      if (response.success) {
        showSuccess('Бронирование успешно перенесено');
        
        // Refresh data to get updated bookings
        await fetchData();
        
        return true;
      } else {
        const errorMessage = handleError(response as any);
        showError(errorMessage);
        return false;
      }
    } catch (error) {
      const errorMessage = handleError(error);
      showError(errorMessage);
      console.error('Failed to reschedule booking:', error);
      return false;
    }
  };

  // Fetch data on mount
  useEffect(() => {
    fetchData();
  }, []);

  const contextValue: AppContextType = {
    user,
    isLoading,
    error,
    studentPackage,
    upcomingBookings,
    pastBookings,
    refreshData: fetchData,
    cancelBooking,
    rescheduleBooking,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}
