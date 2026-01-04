import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, MapPin, Clock, Check, X, Calendar, MessageCircle } from 'lucide-react';
import { BookingRow } from '../../_types/schedule';
import { format } from 'date-fns/format';

interface SlotPopoverProps {
  booking: BookingRow;
  position: { x: number; y: number };
  isOpen: boolean;
  onClose: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onMarkDone?: () => void;
  onReschedule?: () => void;
  onCancel?: () => void;
  onNoShow?: () => void;
}

export default function SlotPopover({
  booking,
  position,
  isOpen,
  onClose,
  onApprove,
  onReject,
  onMarkDone,
  onReschedule,
  onCancel,
  onNoShow
}: SlotPopoverProps) {
  const { t } = useTranslation();
  const popoverRef = useRef<HTMLDivElement>(null);
  
  // Format time for display
  const formatTime = (timeString: string) => {
    return format(new Date(timeString), 'HH:mm');
  };
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'dd.MM.yyyy');
  };
  
  // Handle clicks outside the popover to close it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);
  
  if (!isOpen) return null;
  
  // Determine which actions to show based on booking status
  const showApproveReject = booking.status === 'requested';
  const showMarkDone = booking.status === 'approved';
  const showNoShow = booking.status === 'approved';
  const showReschedule = ['requested', 'approved'].includes(booking.status);
  const showCancel = ['requested', 'approved'].includes(booking.status);
  
  // Calculate popover position
  // Make sure it doesn't go off screen
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  const popoverWidth = 320;
  const popoverHeight = 300;
  
  let x = position.x;
  let y = position.y;
  
  if (x + popoverWidth > screenWidth - 20) {
    x = screenWidth - popoverWidth - 20;
  }
  
  if (y + popoverHeight > screenHeight - 20) {
    y = screenHeight - popoverHeight - 20;
  }
  
  return (
    <div 
      ref={popoverRef}
      className="fixed z-50 bg-white rounded-lg shadow-lg border border-primary-200 w-80"
      style={{ 
        top: y, 
        left: x,
        maxWidth: 'calc(100vw - 40px)',
        maxHeight: 'calc(100vh - 40px)',
        overflow: 'auto'
      }}
    >
      <div className="p-4">
        {/* Header with status */}
        <div className="flex justify-between items-center mb-3">
          <div className={`px-2 py-1 rounded-md text-xs font-medium status-${booking.status}`}>
            {t(`status.${booking.status}`)}
          </div>
          <button onClick={onClose} className="text-primary-400 hover:text-primary-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        {/* Date and time */}
        <div className="flex items-center mb-3">
          <Clock className="h-4 w-4 text-primary-500 mr-2" />
          <div>
            <div className="font-medium text-primary-900">
              {formatDate(booking.start)}
            </div>
            <div className="text-sm text-primary-600">
              {formatTime(booking.start)} - {formatTime(booking.end)}
            </div>
          </div>
        </div>
        
        {/* Student */}
        <div className="mb-3">
          <div className="font-medium text-primary-900">
            {booking.student.name}
          </div>
          {booking.student.phone && (
            <div className="flex items-center text-sm text-primary-600 mt-1">
              <Phone className="h-3.5 w-3.5 mr-1.5" />
              <span>{booking.student.phone}</span>
            </div>
          )}
        </div>
        
        {/* Location */}
        <div className="flex items-center mb-3">
          <MapPin className="h-4 w-4 text-primary-500 mr-2 flex-shrink-0" />
          <div className="text-sm text-primary-700">
            {booking.location.name}{booking.location.address && `, ${booking.location.address}`}
          </div>
        </div>
        
        {/* Type and price */}
        <div className="flex items-center mb-3">
          <div className="px-2 py-1 bg-primary-100 rounded text-xs font-medium text-primary-800">
            {booking.gearbox}
          </div>
          
          {booking.packageName ? (
            <span className="ml-2 text-sm text-primary-600">
              {booking.packageName}
            </span>
          ) : booking.price ? (
            <span className="ml-2 text-sm text-primary-600">
              {booking.price} ₸
            </span>
          ) : null}
        </div>
      </div>
      
      {/* Actions */}
      <div className="border-t border-primary-100 grid grid-cols-1 divide-y divide-primary-100">
        {showApproveReject && (
          <>
            <button
              onClick={onApprove}
              className="py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 flex items-center justify-center"
            >
              <Check className="h-4 w-4 mr-1.5" />
              {t('instructor:today.accept')}
            </button>
            
            <button
              onClick={onReject}
              className="py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 flex items-center justify-center"
            >
              <X className="h-4 w-4 mr-1.5" />
              {t('instructor:today.reject')}
            </button>
          </>
        )}
        
        {showMarkDone && (
          <button
            onClick={onMarkDone}
            className="py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 flex items-center justify-center"
          >
            <Check className="h-4 w-4 mr-1.5" />
            {t('instructor:today.markAsDone')}
          </button>
        )}
        
        {showNoShow && (
          <button
            onClick={onNoShow}
            className="py-2.5 text-sm font-medium text-purple-700 hover:bg-purple-50 flex items-center justify-center"
          >
            <X className="h-4 w-4 mr-1.5" />
            {t('instructor:sessions.status.no_show')}
          </button>
        )}
        
        {showReschedule && (
          <button
            onClick={onReschedule}
            className="py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-50 flex items-center justify-center"
          >
            <Calendar className="h-4 w-4 mr-1.5" />
            {t('instructor:today.reschedule')}
          </button>
        )}
        
        {showCancel && (
          <button
            onClick={onCancel}
            className="py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 flex items-center justify-center"
          >
            <X className="h-4 w-4 mr-1.5" />
            {t('instructor:today.cancel')}
          </button>
        )}
      </div>
    </div>
  );
}
