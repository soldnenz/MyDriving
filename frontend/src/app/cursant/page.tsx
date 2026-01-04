import React from 'react';
import { Link } from 'react-router-dom';
import ProgressCard from './_components/ui/ProgressCard';
import UpcomingCard from './_components/ui/UpcomingCard';
import BookingList from './_components/ui/BookingList';
import EmptyState from './_components/ui/EmptyState';
import Banner from './_components/ui/Banner';
import { BookingCardSkeleton } from './_components/ui/Skeleton';
import { useTranslation } from 'react-i18next';
import { useApp } from './_lib/context';
import { useAlert } from '../../contexts/AlertContext';
import { Calendar } from 'lucide-react';

export default function HomePage() {
  const { t } = useTranslation();
  const { showSuccess } = useAlert();
  const { 
    isLoading, 
    error, 
    studentPackage, 
    upcomingBookings,
    cancelBooking,
    rescheduleBooking,
    refreshData
  } = useApp();

  // Handler for cancel booking with success/error alerts
  const handleCancelBooking = async (bookingId: string) => {
    const success = await cancelBooking(bookingId);
    // Success/error messages are handled in context
    return success;
  };

  // Handler for reschedule booking with success/error alerts
  const handleRescheduleBooking = async (bookingId: string, date: string, time: string) => {
    const success = await rescheduleBooking(bookingId, date, time);
    // Success/error messages are handled in context
    return success;
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <BookingCardSkeleton className="h-40" />
        <BookingCardSkeleton className="h-56" />
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-primary-900 mb-4">{t('home.upcoming.title')}</h2>
          <div className="space-y-3">
            <BookingCardSkeleton className="h-20" />
            <BookingCardSkeleton className="h-20" />
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <Banner 
        type="error" 
        title={error}
        action={{
          label: t('common.retry'),
          onClick: refreshData
        }}
      />
    );
  }

  // If no data or empty data
  if (!studentPackage && upcomingBookings.length === 0) {
    return (
      <EmptyState
        title={t('home.emptyState')}
        actionLabel={t('home.bookCta')}
        actionUrl="/cursant/book"
        icon={<Calendar className="h-8 w-8 text-primary-400" />}
      />
    );
  }

  // Get next upcoming booking (first in the list)
  const nextBooking = upcomingBookings.length > 0 ? upcomingBookings[0] : null;

  return (
    <div className="space-y-6">
      {/* Package progress card */}
      {studentPackage && (
        <ProgressCard packageData={studentPackage} />
      )}

      {/* Next upcoming booking */}
      {nextBooking && (
        <UpcomingCard
          booking={nextBooking}
          onCancel={handleCancelBooking}
          onReschedule={handleRescheduleBooking}
        />
      )}

      {/* Book CTA if no upcoming bookings */}
      {!nextBooking && (
        <Link
          to="/cursant/book"
          className="block w-full bg-gradient-primary text-white text-center py-4 rounded-lg font-medium hover:shadow-md transition-shadow"
        >
          {t('home.bookCta')}
        </Link>
      )}

      {/* Upcoming bookings list (excluding the next one) */}
      {upcomingBookings.length > 1 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-primary-900 mb-4">
            {t('home.upcoming.title')}
          </h2>
          <BookingList items={upcomingBookings.slice(1)} compact />
        </div>
      )}
    </div>
  );
}
