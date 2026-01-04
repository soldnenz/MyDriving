import React from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { Instructor } from '../../_types/booking';

interface InstructorCardProps {
  instructor: Instructor;
  priceSingle: number;
  slots: string[];
  onPickSlot: (time: string) => void;
  isPackage?: boolean;
  disabled?: boolean;
  location?: {
    name: string;
    address: string;
  };
  carInfo?: {
    model: string;
    year: number;
    color: string;
  };
}

export default function InstructorCard({
  instructor,
  priceSingle,
  slots,
  onPickSlot,
  isPackage = false,
  disabled = false,
  location,
  carInfo
}: InstructorCardProps) {
  const { t } = useTranslation();
  
  // Format price
  const formattedPrice = new Intl.NumberFormat('ru-RU').format(priceSingle);
  
  // Get instructor initials for avatar fallback
  const getInitials = () => {
    if (instructor.firstName && instructor.lastName) {
      return `${instructor.firstName[0]}${instructor.lastName[0]}`;
    }
    return instructor.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  };
  
  return (
    <div className="bg-white rounded-lg border border-primary-200 p-4">
      <div className="flex items-center mb-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mr-3 flex-shrink-0">
          {instructor.avatar ? (
            <img 
              src={instructor.avatar} 
              alt={instructor.name} 
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <span className="text-lg font-medium text-primary-700">
              {getInitials()}
            </span>
          )}
        </div>
        
        {/* Instructor info */}
        <div className="flex-1">
          <h3 className="font-medium text-primary-900">
            {instructor.name}
          </h3>
          
          <div className="flex items-center mt-1">
            {/* Rating */}
            {instructor.rating && (
              <div className="flex items-center mr-3">
                <Star className="h-4 w-4 text-yellow-500 mr-1" />
                <span className="text-sm text-primary-700">
                  {instructor.rating.toFixed(1)}
                </span>
              </div>
            )}
            
            {/* Gearbox */}
            <span className="text-sm text-primary-600 bg-primary-50 px-2 py-0.5 rounded">
              {instructor.gearbox === 'AT' 
                ? t('common.gearbox.automatic') 
                : t('common.gearbox.manual')
              }
            </span>
          </div>
        </div>
        
        {/* Price */}
        <div className="text-right">
          {isPackage ? (
            <div className="text-sm font-medium text-primary-700">
              {t('booking.instructor.packageIncluded')}
            </div>
          ) : (
            <div>
              <div className="font-bold text-primary-900">
                {formattedPrice} ₸
              </div>
              <div className="text-xs text-primary-500">
                {t('booking.instructor.perLesson')}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Location and car info */}
      {(location || carInfo) && (
        <div className="mb-3 mt-2 p-2 bg-primary-50 rounded-md">
          {location && (
            <div className="mb-1">
              <p className="text-sm text-primary-700 font-medium">
                {location.name}
              </p>
              <p className="text-xs text-primary-500">
                {location.address}
              </p>
            </div>
          )}
          
          {carInfo && (
            <div className="text-xs text-primary-600 mt-1">
              <span className="font-medium">{t('booking.instructor.car')}:</span> {carInfo.model} ({carInfo.year}), {carInfo.color}
            </div>
          )}
        </div>
      )}
      
      {/* Time slots */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {slots.map(time => {
          // Рассчитаем время окончания занятия (предполагаем, что занятие длится 1 час)
          const startTime = time;
          const [hours, minutes] = startTime.split(':').map(Number);
          const endHours = hours + 1;
          const endTime = `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
          
          return (
            <button
              key={time}
              type="button"
              onClick={() => onPickSlot(time)}
              disabled={disabled}
              className="py-3 px-2 bg-green-50 border-2 border-green-300 hover:bg-green-100 hover:border-green-500 active:scale-98 transition-all rounded-lg text-center text-sm font-medium text-green-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <div className="text-green-800 font-bold">{startTime}</div>
              <div className="text-xs text-green-600">до {endTime}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
