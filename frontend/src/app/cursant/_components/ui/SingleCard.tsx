import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

interface SingleCardProps {
  min: number;
  max: number;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export default function SingleCard({
  min,
  max,
  selected,
  onSelect,
  disabled = false
}: SingleCardProps) {
  const { t } = useTranslation();
  
  // Format prices
  const formattedMin = new Intl.NumberFormat('ru-RU').format(min);
  const formattedMax = new Intl.NumberFormat('ru-RU').format(max);
  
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
      
      {/* Title */}
      <h3 className="text-lg font-semibold text-primary-900 mb-2">
        {t('booking.single.title')}
      </h3>
      
      {/* Price range */}
      <div className="mb-3">
        <div className="text-xl font-bold text-primary-900">
          {min === max 
            ? `${formattedMin} ₸` 
            : t('booking.single.priceRange', { min: formattedMin, max: formattedMax })
          }
        </div>
        <div className="text-sm text-primary-600 mt-1">
          {t('booking.single.priceNote')}
        </div>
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
        {selected ? t('booking.single.selected') : t('booking.single.select')}
      </button>
    </div>
  );
}
