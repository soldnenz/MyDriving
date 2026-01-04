import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Info } from 'lucide-react';
import { Package } from '../../_types/package';

interface PackageCardProps {
  data: Package;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export default function PackageCard({
  data,
  selected,
  onSelect,
  disabled = false
}: PackageCardProps) {
  const { t } = useTranslation();
  const [showInfo, setShowInfo] = React.useState(false);
  
  // Format price
  const formattedPrice = new Intl.NumberFormat('ru-RU').format(data.price);
  
  // Calculate price per lesson
  const pricePerLesson = Math.round(data.price / data.lessons);
  const formattedPricePerLesson = new Intl.NumberFormat('ru-RU').format(pricePerLesson);
  
  return (
    <div 
      className={`
        relative p-4 rounded-lg border-2 transition-all
        ${selected 
          ? 'border-primary-600 bg-primary-50' 
          : 'border-primary-200 bg-white hover:border-primary-300'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
      onClick={disabled ? undefined : onSelect}
    >
      {/* Selected indicator */}
      {selected && (
        <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-primary-600 flex items-center justify-center">
          <Check className="h-4 w-4 text-white" />
        </div>
      )}
      
      {/* Package name */}
      <h3 className="text-lg font-semibold text-primary-900 mb-2">
        {data.name}
      </h3>
      
      {/* Package details */}
      <div className="flex items-center text-primary-700 mb-3">
        <span className="font-medium">{data.lessons} {t('booking.package.lessons')}</span>
        <span className="mx-2">•</span>
        <span>{t('booking.package.validDays', { days: data.validDays })}</span>
      </div>
      
      {/* Price */}
      <div className="mb-3">
        <div className="text-xl font-bold text-primary-900">
          {formattedPrice} ₸
        </div>
        <div className="text-sm text-primary-600">
          {t('booking.package.pricePerLesson', { price: formattedPricePerLesson })}
        </div>
      </div>
      
      {/* Policy info button */}
      <div className="relative">
        <button
          type="button"
          className="flex items-center text-sm text-primary-500 hover:text-primary-700"
          onClick={(e) => {
            e.stopPropagation();
            setShowInfo(!showInfo);
          }}
        >
          <Info className="h-4 w-4 mr-1" />
          {t('booking.package.policy')}
        </button>
        
        {/* Policy popover */}
        {showInfo && (
          <div className="absolute bottom-full left-0 mb-2 w-64 p-3 bg-white rounded-lg shadow-lg border border-primary-200 z-10">
            <h4 className="font-medium text-primary-900 mb-1">
              {t('booking.package.policyTitle')}
            </h4>
            <p className="text-sm text-primary-700">
              {t('booking.package.policyDescription', { hours: data.policy.cancelHours })}
            </p>
            <div className="absolute -bottom-2 left-4 w-4 h-4 bg-white border-b border-r border-primary-200 transform rotate-45"></div>
          </div>
        )}
      </div>
      
      {/* Select button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onSelect();
        }}
        disabled={disabled}
        className={`
          mt-4 w-full py-2 rounded-lg font-medium transition-colors
          ${selected 
            ? 'bg-primary-600 text-white' 
            : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
          }
          ${disabled ? 'cursor-not-allowed' : ''}
        `}
      >
        {selected ? t('booking.package.selected') : t('booking.package.select')}
      </button>
    </div>
  );
}
