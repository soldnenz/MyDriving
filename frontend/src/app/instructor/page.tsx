import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { getInstructorOverview } from './_lib/api';
import KpiTiles from './_components/ui/KpiTiles';
import TodayList from './_components/ui/TodayList';
import Toast from './_components/ui/Toast';
import CancelReasonDialog from './_components/ui/CancelReasonDialog';
import { BookingRow } from './_types/schedule';
import useToast from './_hooks/useToast';

export default function InstructorTodayPage() {
  const { t } = useTranslation('instructor');
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kpiData, setKpiData] = useState({
    pendingRequests: 0,
    todayConfirmed: 0,
    freeWindows: 0,
    cancelledToday: 0
  });
  const [todayBookings, setTodayBookings] = useState<BookingRow[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  
  // Fetch today's overview data
  useEffect(() => {
    const fetchOverview = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await getInstructorOverview();
        setKpiData(data.kpi);
        setTodayBookings(data.today);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchOverview();
  }, []);
  
  // Handle booking actions
  const handleViewBooking = (booking: BookingRow) => {
    // In a real app, this might open a detailed view or navigate to a detail page
    console.log('View booking:', booking);
  };
  
  const handleMarkDone = async (booking: BookingRow) => {
    // In a real app, we would call an API to mark the booking as done
    console.log('Mark as done:', booking);
    
    // For demo, let's simulate success
    showSuccessToast(t('instructor:messages.done'));
    
    // Update the local state to reflect the change
    setTodayBookings(bookings => 
      bookings.map(b => 
        b.id === booking.id 
          ? { ...b, status: 'done' } 
          : b
      )
    );
  };
  
  const handleReschedule = (booking: BookingRow) => {
    // In a real app, this would open a reschedule modal
    console.log('Reschedule:', booking);
  };
  
  const handleCancel = (booking: BookingRow) => {
    setSelectedBooking(booking);
    setShowCancelDialog(true);
  };
  
  const handleConfirmCancel = async (reason: string, comment?: string) => {
    if (!selectedBooking) return;
    
    // In a real app, we would call an API to cancel the booking
    console.log('Cancel booking:', selectedBooking, reason, comment);
    
    // For demo, let's simulate success
    showSuccessToast(t('instructor:messages.cancel'));
    
    // Update the local state to reflect the change
    setTodayBookings(bookings => 
      bookings.map(b => 
        b.id === selectedBooking.id 
          ? { ...b, status: 'cancelled' } 
          : b
      )
    );
    
    setShowCancelDialog(false);
    setSelectedBooking(null);
  };
  
  return (
    <div className="space-y-6">
      {/* KPI Tiles */}
      <KpiTiles data={kpiData} isLoading={isLoading} />
      
      {/* Main content - Today's bookings */}
      <div>
        <h2 className="text-xl font-semibold text-primary-900 mb-4">
          {t('instructor:header.today')}
        </h2>
        
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{t('instructor:today.errorState')}</span>
            <button 
              onClick={() => window.location.reload()}
              className="ml-auto text-sm text-red-600 hover:text-red-800 font-medium"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <TodayList 
            bookings={todayBookings}
            onView={handleViewBooking}
            onMarkDone={handleMarkDone}
            onReschedule={handleReschedule}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        )}
      </div>
      
      {/* Cancel Reason Dialog */}
      <CancelReasonDialog 
        isOpen={showCancelDialog}
        onClose={() => setShowCancelDialog(false)}
        onConfirm={handleConfirmCancel}
        title={t('instructor:requests.cancelReason.title')}
      />
      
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
