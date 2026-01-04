import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Search, X } from 'lucide-react';

interface RequestFiltersProps {
  filters: {
    dateFrom?: string;
    dateTo?: string;
    status?: string;
    type?: string;
    locationId?: string;
  };
  locations: Array<{ id: string; name: string }>;
  onFilterChange: (filters: any) => void;
  onClearFilters: () => void;
}

export default function RequestFilters({
  filters,
  locations,
  onFilterChange,
  onClearFilters
}: RequestFiltersProps) {
  const { t } = useTranslation();
  
  const handleDateFromChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, dateFrom: e.target.value });
  };
  
  const handleDateToChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, dateTo: e.target.value });
  };
  
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({ ...filters, status: e.target.value });
  };
  
  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({ ...filters, type: e.target.value });
  };
  
  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({ ...filters, locationId: e.target.value });
  };
  
  // Check if any filter is active
  const hasActiveFilters = Object.values(filters).some(val => val !== undefined && val !== '');

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-5">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-medium text-primary-900">
          <Search className="inline-block mr-1.5 h-4 w-4 text-primary-600" />
          {t('instructor:common.filters')}
        </h3>
        
        {hasActiveFilters && (
          <button 
            onClick={onClearFilters}
            className="text-sm text-primary-600 hover:text-primary-800 flex items-center"
          >
            <X className="h-3.5 w-3.5 mr-1" />
            {t('instructor:common.clearFilters')}
          </button>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Date Range */}
        <div className="col-span-2 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="date-from" className="block text-xs text-primary-700 mb-1">
              {t('instructor:requests.filters.date')} от
            </label>
            <input
              type="date"
              id="date-from"
              value={filters.dateFrom || ''}
              onChange={handleDateFromChange}
              className="w-full rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring-primary-400"
            />
          </div>
          <div>
            <label htmlFor="date-to" className="block text-xs text-primary-700 mb-1">
              {t('instructor:requests.filters.date')} до
            </label>
            <input
              type="date"
              id="date-to"
              value={filters.dateTo || ''}
              onChange={handleDateToChange}
              className="w-full rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring-primary-400"
            />
          </div>
        </div>
        
        {/* Status */}
        <div>
          <label htmlFor="status" className="block text-xs text-primary-700 mb-1">
            {t('instructor:requests.filters.status')}
          </label>
          <div className="relative">
            <select
              id="status"
              value={filters.status || ''}
              onChange={handleStatusChange}
              className="w-full appearance-none rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring-primary-400"
            >
              <option value="">{t('instructor:requests.filters.all')}</option>
              <option value="new">{t('instructor:requests.filters.new')}</option>
              <option value="pending">{t('instructor:requests.filters.pending')}</option>
            </select>
            <ChevronDown className="absolute right-2 top-2 h-4 w-4 text-primary-400" />
          </div>
        </div>
        
        {/* Type */}
        <div>
          <label htmlFor="type" className="block text-xs text-primary-700 mb-1">
            {t('instructor:requests.filters.type')}
          </label>
          <div className="relative">
            <select
              id="type"
              value={filters.type || ''}
              onChange={handleTypeChange}
              className="w-full appearance-none rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring-primary-400"
            >
              <option value="">{t('instructor:requests.filters.all')}</option>
              <option value="single">{t('instructor:requests.filters.single')}</option>
              <option value="package">{t('instructor:requests.filters.package')}</option>
            </select>
            <ChevronDown className="absolute right-2 top-2 h-4 w-4 text-primary-400" />
          </div>
        </div>
        
        {/* Location */}
        <div>
          <label htmlFor="location" className="block text-xs text-primary-700 mb-1">
            {t('instructor:requests.filters.location')}
          </label>
          <div className="relative">
            <select
              id="location"
              value={filters.locationId || ''}
              onChange={handleLocationChange}
              className="w-full appearance-none rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring-primary-400"
            >
              <option value="">{t('instructor:requests.filters.all')}</option>
              {locations.map(location => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-2 h-4 w-4 text-primary-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
