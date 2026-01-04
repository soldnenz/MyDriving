import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { Loader } from '../../../../components/ui/Loader';

interface BookingDetails {
  date: string;
  time: string;
  endTime?: string;
  instructorName: string;
  gearbox: string;
  price?: number;
  isPackage?: boolean;
  locationName?: string;
  carInfo?: {
    model: string;
    year: number;
    color: string;
  };
}

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  details: BookingDetails;
  onConfirm: () => Promise<void>;
  loading: boolean;
}

export default function ConfirmModal({
  open,
  onClose,
  details,
  onConfirm,
  loading
}: ConfirmModalProps) {
  const { t } = useTranslation();
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleDateString('ru-RU', { month: 'short' });
    const weekday = date.toLocaleDateString('ru-RU', { weekday: 'short' });
    return `${weekday}, ${day} ${month}`;
  };
  
  // Format price
  const formattedPrice = details.price 
    ? new Intl.NumberFormat('ru-RU').format(details.price)
    : null;
  
  if (!open) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-primary-900">
            {t('booking.confirm.title')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-primary-100"
          >
            <X className="h-5 w-5 text-primary-500" />
          </button>
        </div>
        
        {/* Booking details */}
        <div className="bg-primary-50 rounded-lg p-4 mb-4">
          <div className="text-lg font-medium text-primary-900 mb-2">
            {formatDate(details.date)}
          </div>
          <div className="text-lg font-bold text-primary-700 bg-primary-100 py-1 px-3 rounded-md inline-block mb-2">
            {details.time}{details.endTime ? ` - ${details.endTime}` : ''}
          </div>
          <div className="text-primary-700 mb-1">
            {details.instructorName} • {details.gearbox === 'AT' 
              ? t('common.gearbox.automatic') 
              : t('common.gearbox.manual')
            }
          </div>
          
          {details.locationName && (
            <div className="text-sm text-primary-600 mt-1">
              <span className="font-medium">{t('booking.confirm.location')}:</span> {details.locationName}
            </div>
          )}
          
          {details.carInfo && (
            <div className="text-sm text-primary-600 mt-1">
              <span className="font-medium">{t('booking.instructor.car')}:</span> {details.carInfo.model} ({details.carInfo.year}), {details.carInfo.color}
            </div>
          )}
        </div>
        
        {/* Price info */}
        <div className="mb-6">
          {details.isPackage ? (
            <div className="flex items-center justify-between">
              <span className="text-primary-700">{t('booking.confirm.packageDeduction')}</span>
              <span className="font-medium text-primary-900">1 {t('booking.confirm.lesson')}</span>
            </div>
          ) : formattedPrice ? (
            <div className="flex items-center justify-between">
              <span className="text-primary-700">{t('booking.confirm.price')}</span>
              <span className="font-bold text-primary-900">{formattedPrice} ₸</span>
            </div>
          ) : null}
        </div>
        
        {/* Action buttons */}
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-primary-300 rounded-md text-primary-700 hover:bg-primary-50 transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors flex items-center"
          >
            {loading && <Loader size="sm" inline color="white" className="mr-2" />}
            {t('booking.confirm.button')}
          </button>
        </div>
      </div>
    </div>
  );
}
