import { Sun, Moon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type TimeFilterValue = 'all' | 'morning' | 'day' | 'evening';

interface TimeFiltersProps {
  value: TimeFilterValue;
  onChange: (value: TimeFilterValue) => void;
  showOnlyAvailable: boolean;
  onToggleAvailable: () => void;
}

export default function TimeFilters({
  value,
  onChange,
  showOnlyAvailable,
  onToggleAvailable
}: TimeFiltersProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      
      {/* Time of day filter */}
      <div>
        <label className="block text-sm font-medium text-primary-700 mb-2">
          {t('booking.schedule.timeFilters.title')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onChange('all')}
            className={`px-4 py-3 rounded-lg text-sm font-medium text-center ${
              value === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
          >
            {t('booking.schedule.timeFilters.all')}
          </button>
          
          <button
            type="button"
            onClick={() => onChange('morning')}
            className={`px-4 py-3 rounded-lg text-sm font-medium flex flex-col justify-center items-center ${
              value === 'morning'
                ? 'bg-primary-600 text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
          >
            <Sun className="h-5 w-5 mb-1 text-yellow-500" />
            <div>{t('booking.schedule.timeFilters.morning')}</div>
            <div className="text-xs opacity-80">07:00–12:00</div>
          </button>
          
          <button
            type="button"
            onClick={() => onChange('day')}
            className={`px-4 py-3 rounded-lg text-sm font-medium flex flex-col justify-center items-center ${
              value === 'day'
                ? 'bg-primary-600 text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
          >
            <Sun className="h-5 w-5 mb-1 text-orange-500" />
            <div>{t('booking.schedule.timeFilters.day')}</div>
            <div className="text-xs opacity-80">12:00–17:00</div>
          </button>
          
          <button
            type="button"
            onClick={() => onChange('evening')}
            className={`px-4 py-3 rounded-lg text-sm font-medium flex flex-col justify-center items-center ${
              value === 'evening'
                ? 'bg-primary-600 text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
          >
            <Moon className="h-5 w-5 mb-1 text-indigo-400" />
            <div>{t('booking.schedule.timeFilters.evening')}</div>
            <div className="text-xs opacity-80">17:00–21:00</div>
          </button>
        </div>
      </div>
      
      {/* Show only available toggle */}
      <div className="flex items-center">
        <label className="inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={showOnlyAvailable}
            onChange={onToggleAvailable}
          />
          <div className="relative w-11 h-6 bg-primary-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
          <span className="ml-3 text-sm font-medium text-primary-700">
            {t('booking.schedule.timeFilters.showOnlyAvailable')}
          </span>
        </label>
      </div>
    </div>
  );
}
