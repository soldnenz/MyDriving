import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { Loader } from '../../../../components/ui/Loader';

interface SchoolOption {
  id: string;
  name: string;
}

interface SchoolSelectProps {
  value: string | null;
  onChange: (value: string) => void;
  options: SchoolOption[];
  isLoading?: boolean;
  disabled?: boolean;
}

export default function SchoolSelect({
  value,
  onChange,
  options,
  isLoading = false,
  disabled = false
}: SchoolSelectProps) {
  const { t } = useTranslation();
  
  // Handle select change
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange(e.target.value);
  };
  
  // Find selected school name
  const selectedSchool = options.find(school => school.id === value);
  
  return (
    <div className="relative">
      {/* Custom select styling */}
      <div className={`
        relative block w-full px-4 py-3 bg-white border rounded-lg appearance-none
        ${value ? 'border-primary-300' : 'border-primary-200'}
        ${disabled ? 'bg-primary-50 text-primary-400 cursor-not-allowed' : 'text-primary-900 cursor-pointer'}
        focus-within:ring focus-within:ring-primary-200 focus-within:border-primary-400
      `}>
        <select
          value={value || ''}
          onChange={handleChange}
          disabled={disabled || isLoading}
          className="w-full bg-transparent appearance-none focus:outline-none disabled:cursor-not-allowed"
        >
          <option value="" disabled>
            {isLoading ? t('common.loading') : t('booking.step1.selectSchool')}
          </option>
          
          {/* No school option (only single lessons) */}
          <option value="no-school">
            {t('booking.step1.noSchool')}
          </option>
          
          {/* School options */}
          {options.map(school => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </select>
        
        {/* Dropdown icon */}
        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
          <ChevronDown className="h-5 w-5 text-primary-400" />
        </div>
      </div>
      
      {/* Loading state */}
      {isLoading && (
        <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
          <Loader size="sm" />
        </div>
      )}
    </div>
  );
}
