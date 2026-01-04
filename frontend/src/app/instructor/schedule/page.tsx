import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Filter, Calendar, Clock } from 'lucide-react';
import ScheduleCalendar from '../_components/ui/ScheduleCalendar';
import SlotPopover from '../_components/ui/SlotPopover';
import Toast from '../_components/ui/Toast';
import useToast from '../_hooks/useToast';
import useInstructorSchedule from '../_hooks/useInstructorSchedule';
import { BookingRow } from '../_types/schedule';
import { useApp } from '../_lib/context';

export default function SchedulePage() {
  const { t } = useTranslation();
  const { user } = useApp();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // Filter state
  const [filters, setFilters] = useState({
    view: 'week' as 'week' | 'month',
    locationId: '',
    gearbox: '',
    status: ''
  });
  
  // State for selected booking and popover
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [popoverPosition, setPopoverPosition] = useState({ x: 0, y: 0 });
  const [showPopover, setShowPopover] = useState(false);
  
  // Get schedule data using custom hook
  const { 
    bookings, 
    blocks,
    isLoading,
    error,
    moveSlot,
    blockTimeSlot,
    refreshSchedule
  } = useInstructorSchedule(filters);
  
  // Handle filter changes
  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };
  
  // Handle slot click
  const handleSlotClick = (date: string, hour: number) => {
    // Find booking for this slot if any
    const booking = bookings.find(b => {
      const bookingDate = b.start.split('T')[0];
      const bookingHour = parseInt(b.start.split('T')[1].split(':')[0], 10);
      return bookingDate === date && bookingHour === hour;
    });
    
    if (booking) {
      // Set position from click event
      setPopoverPosition({ x: window.event ? (window.event as MouseEvent).clientX : 100, y: window.event ? (window.event as MouseEvent).clientY : 100 });
      setSelectedBooking(booking);
      setShowPopover(true);
    } else {
      // Empty slot - could open a "create booking" modal here
      console.log('Empty slot clicked:', date, hour);
    }
  };
  
  // Handle booking move (drag & drop)
  const handleMoveBooking = async (booking: BookingRow, date: string, hour: number) => {
    try {
      const success = await moveSlot(booking.id, date, `${hour.toString().padStart(2, '0')}:00`);
      
      if (success) {
        showSuccessToast(t('instructor:messages.move'));
      } else {
        showErrorToast(t('instructor:schedule.conflictError'));
      }
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  // Handle block selection
  const handleBlockSelect = (startDate: string, startHour: number, endDate: string, endHour: number) => {
    // Format dates for API
    const formattedStartDate = `${startDate}T${startHour.toString().padStart(2, '0')}:00:00`;
    const formattedEndDate = `${endDate}T${(endHour + 1).toString().padStart(2, '0')}:00:00`;
    
    // Call API to block time
    blockTimeSlot({ dateFrom: formattedStartDate, dateTo: formattedEndDate })
      .then(success => {
        if (success) {
          showSuccessToast(t('instructor:messages.block'));
        } else {
          showErrorToast(t('errors.action'));
        }
      })
      .catch(() => {
        showErrorToast(t('errors.action'));
      });
  };
  
  // Popover actions
  const handleClosePopover = () => {
    setShowPopover(false);
  };
  
  const handleApprove = () => {
    if (!selectedBooking) return;
    
    // In real app, would call API
    console.log('Approve booking:', selectedBooking);
    showSuccessToast(t('instructor:messages.approve'));
    setShowPopover(false);
    refreshSchedule();
  };
  
  const handleReject = () => {
    if (!selectedBooking) return;
    
    // In real app, would show reject dialog
    console.log('Reject booking:', selectedBooking);
    showSuccessToast(t('instructor:messages.reject'));
    setShowPopover(false);
    refreshSchedule();
  };
  
  const handleMarkDone = () => {
    if (!selectedBooking) return;
    
    // In real app, would call API
    console.log('Mark as done:', selectedBooking);
    showSuccessToast(t('instructor:messages.done'));
    setShowPopover(false);
    refreshSchedule();
  };
  
  const handleNoShow = () => {
    if (!selectedBooking) return;
    
    // In real app, would call API
    console.log('Mark as no-show:', selectedBooking);
    showSuccessToast(t('instructor:messages.no_show'));
    setShowPopover(false);
    refreshSchedule();
  };
  
  const handleReschedule = () => {
    if (!selectedBooking) return;
    
    // In real app, would open reschedule modal
    console.log('Reschedule booking:', selectedBooking);
    setShowPopover(false);
  };
  
  const handleCancel = () => {
    if (!selectedBooking) return;
    
    // In real app, would show cancel dialog
    console.log('Cancel booking:', selectedBooking);
    showSuccessToast(t('instructor:messages.cancel'));
    setShowPopover(false);
    refreshSchedule();
  };
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-primary-900">
          {t('instructor:header.schedule')}
        </h2>
        
        <div className="flex items-center space-x-2">
          <button 
            className="flex items-center px-3 py-1.5 bg-primary-100 text-primary-800 rounded-md hover:bg-primary-200 text-sm"
          >
            <Clock className="w-4 h-4 mr-1.5" />
            {t('instructor:schedule.recurringWindow')}
          </button>
          
          <button 
            className="flex items-center px-3 py-1.5 bg-primary-100 text-primary-800 rounded-md hover:bg-primary-200 text-sm"
          >
            <Calendar className="w-4 h-4 mr-1.5" />
            {t('instructor:schedule.blockVacation')}
          </button>
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm">
        <div className="flex items-center mb-3">
          <Filter className="w-4 h-4 text-primary-600 mr-1.5" />
          <h3 className="text-sm font-medium text-primary-800">
            {t('instructor:common.filters')}
          </h3>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="location" className="block text-xs text-primary-700 mb-1">
              {t('instructor:schedule.filters.location')}
            </label>
            <select
              id="location"
              value={filters.locationId}
              onChange={(e) => handleFilterChange('locationId', e.target.value)}
              className="w-full rounded-md border-primary-300 text-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="">{t('instructor:requests.filters.all')}</option>
              {user?.locations?.map(loc => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label htmlFor="gearbox" className="block text-xs text-primary-700 mb-1">
              {t('instructor:schedule.filters.gearbox')}
            </label>
            <select
              id="gearbox"
              value={filters.gearbox}
              onChange={(e) => handleFilterChange('gearbox', e.target.value)}
              className="w-full rounded-md border-primary-300 text-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="">{t('instructor:requests.filters.all')}</option>
              <option value="AT">{t('instructor:common.gearbox.automatic')}</option>
              <option value="MT">{t('instructor:common.gearbox.manual')}</option>
            </select>
          </div>
          
          <div>
            <label htmlFor="status" className="block text-xs text-primary-700 mb-1">
              {t('instructor:schedule.filters.status')}
            </label>
            <select
              id="status"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full rounded-md border-primary-300 text-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="">{t('instructor:schedule.filters.allStatuses')}</option>
              <option value="approved">{t('instructor:schedule.filters.confirmedOnly')}</option>
            </select>
          </div>
        </div>
      </div>
      
      {/* Calendar */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-primary-100 rounded-md w-1/3"></div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-8 bg-primary-100 rounded-md"></div>
              ))}
            </div>
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 bg-primary-50 rounded-md"></div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <ScheduleCalendar
          bookings={bookings}
          blocks={blocks}
          onClickSlot={handleSlotClick}
          onMoveBooking={handleMoveBooking}
          onBlockSelect={handleBlockSelect}
        />
      )}
      
      {/* Slot popover */}
      {selectedBooking && (
        <SlotPopover
          booking={selectedBooking}
          position={popoverPosition}
          isOpen={showPopover}
          onClose={handleClosePopover}
          onApprove={handleApprove}
          onReject={handleReject}
          onMarkDone={handleMarkDone}
          onReschedule={handleReschedule}
          onCancel={handleCancel}
          onNoShow={handleNoShow}
        />
      )}
      
      {/* Toast notification */}
      <Toast 
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}
