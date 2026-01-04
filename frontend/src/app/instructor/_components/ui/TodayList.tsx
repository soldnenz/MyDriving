import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, MapPin, Calendar, MoreVertical } from 'lucide-react';
import { BookingRow } from '../../_types/schedule';
import { format } from 'date-fns/format';

interface TodayListProps {
  bookings: BookingRow[];
  onView: (booking: BookingRow) => void;
  onMarkDone: (booking: BookingRow) => void;
  onReschedule: (booking: BookingRow) => void;
  onCancel: (booking: BookingRow) => void;
  isLoading?: boolean;
}

export default function TodayList({ 
  bookings, 
  onView, 
  onMarkDone, 
  onReschedule, 
  onCancel, 
  isLoading = false 
}: TodayListProps) {
  const { t } = useTranslation('instructor');
  
  // Sort bookings by time
  const sortedBookings = [...bookings].sort((a, b) => {
    return new Date(a.start).getTime() - new Date(b.start).getTime();
  });
  
  const formatTime = (timeString: string) => {
    return format(new Date(timeString), 'HH:mm');
  };
  
  if (isLoading) {
    return (
      <div className="space-y-4 mt-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg shadow-sm p-4 animate-pulse">
            <div className="flex justify-between items-center">
              <div className="space-y-3 w-3/4">
                <div className="h-5 bg-primary-100 rounded-full w-1/3"></div>
                <div className="h-4 bg-primary-100 rounded-full w-1/2"></div>
                <div className="h-4 bg-primary-100 rounded-full w-1/4"></div>
              </div>
              <div className="h-8 bg-primary-100 rounded-full w-1/6"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  
  if (sortedBookings.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 text-center mt-6">
        <Calendar className="h-12 w-12 mx-auto text-primary-200 mb-3" />
        <h3 className="text-lg font-medium text-primary-800 mb-1">
          {t('today.emptyState')}
        </h3>
      </div>
    );
  }
  
  return (
    <div className="space-y-4 mt-6">
      {sortedBookings.map((booking) => (
        <div 
          key={booking.id} 
          className="bg-white rounded-lg shadow-sm overflow-hidden border border-primary-50"
        >
          {/* Main content */}
          <div className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-primary-900">
                  {formatTime(booking.start)} - {formatTime(booking.end)}
                </h3>
                
                <div className="mt-1 flex items-center">
                  <span className="font-medium text-primary-800">
                    {booking.student.name}
                  </span>
                  
                  {booking.gearbox && (
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-primary-100 text-primary-800 rounded">
                      {booking.gearbox}
                    </span>
                  )}
                  
                  {booking.packageName && (
                    <span className="ml-2 text-xs text-primary-600">
                      {booking.packageName}
                    </span>
                  )}
                </div>
                
                <div className="mt-1.5 flex items-center text-sm text-primary-600">
                  <MapPin className="h-3.5 w-3.5 mr-1" />
                  <span>{booking.location.name}</span>
                </div>
                
                {booking.student.phone && (
                  <div className="mt-1.5 flex items-center text-sm text-primary-600">
                    <Phone className="h-3.5 w-3.5 mr-1" />
                    <span>{booking.student.phone}</span>
                  </div>
                )}
              </div>
              
              <div className={`px-2 py-1 rounded-md text-xs font-medium status-${booking.status}`}>
                {t(`status.${booking.status}`) || booking.status}
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex border-t border-primary-50 divide-x divide-primary-50">
            <button
              onClick={() => onView(booking)}
              className="flex-1 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50"
            >
              {t('today.view')}
            </button>
            
            {booking.status === 'approved' && (
              <button
                onClick={() => onMarkDone(booking)}
                className="flex-1 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                {t('today.markAsDone')}
              </button>
            )}
            
            <button
              onClick={() => onReschedule(booking)}
              className="flex-1 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50"
            >
              {t('today.reschedule')}
            </button>
            
            <button
              onClick={() => onCancel(booking)}
              className="flex-1 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              {t('today.cancel')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
