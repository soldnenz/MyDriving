import React from 'react';
import { useTranslation } from 'react-i18next';
import { GearboxType } from '../../_types/user';

interface GearboxSelectProps {
  value: GearboxType | null;
  onChange: (value: GearboxType) => void;
  disabled?: boolean;
}

export default function GearboxSelect({
  value,
  onChange,
  disabled = false
}: GearboxSelectProps) {
  const { t } = useTranslation();
  
  // Gearbox options
  const options: { value: GearboxType; label: string }[] = [
    { value: 'AT', label: t('common.gearbox.automatic') },
    { value: 'MT', label: t('common.gearbox.manual') }
  ];
  
  return (
    <div className="flex space-x-3">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          disabled={disabled}
          className={`
            flex-1 py-3 px-4 rounded-lg border-2 transition-all
            ${value === option.value 
              ? 'border-primary-600 bg-primary-50 text-primary-700 font-medium' 
              : 'border-primary-200 bg-white text-primary-600 hover:border-primary-300'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
