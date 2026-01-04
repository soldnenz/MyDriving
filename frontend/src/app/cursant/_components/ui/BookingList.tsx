
import React from 'react';
import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Booking } from '../../_types/booking';
import StatusChip from './StatusChip';

interface BookingListProps {
  items: Booking[];
  compact?: boolean;
}

export default function BookingList({ items, compact = false }: BookingListProps) {
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {items.map((booking) => (
        <Link
          key={booking.id}
          to={`/cursant/history?id=${booking.id}`}
          className={`flex items-center p-3 ${compact ? 'bg-primary-50' : 'bg-white'} rounded-lg hover:bg-primary-100 transition-colors`}
        >
          <div className="flex-shrink-0 mr-3">
            <Clock className="h-5 w-5 text-primary-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-center">
              <span className="font-medium text-primary-700">
                {formatDate(booking.date)}, {booking.time}
              </span>
              <span className="mx-2 text-primary-300">—</span>
              <span className="text-primary-600">
                {booking.instructorName} ({booking.gearbox === 'AT' ? 'АКПП' : 'МКПП'})
              </span>
            </div>
          </div>
          <div className="ml-3">
            <StatusChip status={booking.status} />
          </div>
        </Link>
      ))}
    </div>
  );
}
