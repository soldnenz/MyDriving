import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { BookingCardSkeleton } from '../_components/ui/Skeleton';
import BookingList from '../_components/ui/BookingList';
import EmptyState from '../_components/ui/EmptyState';
import Banner from '../_components/ui/Banner';
import { Calendar } from 'lucide-react';
import { getBookings } from '../../../lib/api/student';
import { useErrorHandler } from '../../../lib/api/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';
import { BookingDisplay } from '../_types/booking';
import { mapBookingToDisplay } from '../_lib/utils';

export default function HistoryPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  
  // Data state
  const [upcomingBookings, setUpcomingBookings] = useState<BookingDisplay[]>([]);
  const [pastBookings, setPastBookings] = useState<BookingDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { handleError } = useErrorHandler();
  const { showError } = useAlert();
  
  // Get bookings on mount
  React.useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch upcoming and past bookings in parallel
        const [upcomingResponse, pastResponse] = await Promise.all([
          getBookings({ status: 'upcoming' }),
          getBookings({ status: 'past' }),
        ]);
        
        if (upcomingResponse.success && upcomingResponse.data) {
          const upcomingDisplay = upcomingResponse.data.map(booking => 
            mapBookingToDisplay(booking)
          );
          setUpcomingBookings(upcomingDisplay);
        } else if (!upcomingResponse.success) {
          const errorMessage = handleError(upcomingResponse as any);
          showError(errorMessage);
          setError(errorMessage);
        }
        
        if (pastResponse.success && pastResponse.data) {
          const pastDisplay = pastResponse.data.map(booking => 
            mapBookingToDisplay(booking)
          );
          setPastBookings(pastDisplay);
        } else if (!pastResponse.success) {
          const errorMessage = handleError(pastResponse as any);
          showError(errorMessage);
          if (!error) setError(errorMessage);
        }
      } catch (err) {
        const errorMessage = handleError(err);
        showError(errorMessage);
        setError(errorMessage);
        console.error('Error fetching bookings:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchBookings();
  }, []);
  
  // Check if a specific booking ID is requested
  const bookingId = searchParams.get('id');
  
  // If loading
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex space-x-4 mb-6">
          <div className="h-10 w-32 bg-primary-100 animate-pulse rounded-lg"></div>
          <div className="h-10 w-32 bg-primary-100 animate-pulse rounded-lg"></div>
        </div>
        <BookingCardSkeleton className="h-20" />
        <BookingCardSkeleton className="h-20" />
        <BookingCardSkeleton className="h-20" />
      </div>
    );
  }
  
  // If error
  if (error) {
    return (
      <Banner 
        type="error" 
        title={error}
        action={{
          label: t('common.retry'),
          onClick: () => window.location.reload()
        }}
      />
    );
  }
  
  // Get current bookings based on active tab
  const currentBookings = activeTab === 'upcoming' ? upcomingBookings : pastBookings;
  
  // If no bookings
  if (currentBookings.length === 0) {
    return (
      <div>
        {/* Tabs */}
        <div className="flex space-x-4 mb-6 border-b border-primary-200">
          <button
            className={`py-2 px-4 font-medium ${
              activeTab === 'upcoming' 
                ? 'text-primary-700 border-b-2 border-primary-600' 
                : 'text-primary-500 hover:text-primary-700'
            }`}
            onClick={() => setActiveTab('upcoming')}
          >
            {t('history.tabs.upcoming')}
          </button>
          <button
            className={`py-2 px-4 font-medium ${
              activeTab === 'past' 
                ? 'text-primary-700 border-b-2 border-primary-600' 
                : 'text-primary-500 hover:text-primary-700'
            }`}
            onClick={() => setActiveTab('past')}
          >
            {t('history.tabs.past')}
          </button>
        </div>
        
        <EmptyState
          title={activeTab === 'upcoming' 
            ? t('history.emptyUpcoming') 
            : t('history.emptyPast')
          }
          actionLabel={activeTab === 'upcoming' ? t('history.bookNow') : undefined}
          actionUrl={activeTab === 'upcoming' ? '/cursant/book' : undefined}
          icon={<Calendar className="h-8 w-8 text-primary-400" />}
        />
      </div>
    );
  }
  
  return (
    <div>
      {/* Tabs */}
      <div className="flex space-x-4 mb-6 border-b border-primary-200">
        <button
          className={`py-2 px-4 font-medium ${
            activeTab === 'upcoming' 
              ? 'text-primary-700 border-b-2 border-primary-600' 
              : 'text-primary-500 hover:text-primary-700'
          }`}
          onClick={() => setActiveTab('upcoming')}
        >
          {t('history.tabs.upcoming')}
        </button>
        <button
          className={`py-2 px-4 font-medium ${
            activeTab === 'past' 
              ? 'text-primary-700 border-b-2 border-primary-600' 
              : 'text-primary-500 hover:text-primary-700'
          }`}
          onClick={() => setActiveTab('past')}
        >
          {t('history.tabs.past')}
        </button>
      </div>
      
      {/* Bookings list */}
      <BookingList items={currentBookings} />
    </div>
  );
}
