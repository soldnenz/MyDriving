'use client';

import React, { useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { Booking } from '../../_types/booking';
import { useTranslation } from 'react-i18next';
import { mockApi } from '../../_lib/mock-data';
import { Loader } from '../../../../components/ui/Loader';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (date: string, time: string) => Promise<boolean>;
  booking: Booking;
  isLoading: boolean;
}

export default function RescheduleModal({
  isOpen,
  onClose,
  onConfirm,
  booking,
  isLoading
}: RescheduleModalProps) {
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState<string>(booking.date);
  const [selectedTime, setSelectedTime] = useState<string>(booking.time);
  const [availableTimes, setAvailableTimes] = useState<string[]>(['09:00', '10:00', '11:00', '12:00', '14:00', '15:00']);

  // In a real app, we would fetch available times when date changes
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value;
    setSelectedDate(date);
    
    // Simulate fetching available times for the selected date
    mockApi.getAvailability('school-1', booking.gearbox, date).then((data) => {
      const times = data.flatMap(item => item.slots);
      setAvailableTimes(times);
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-lg">
        <h3 className="text-xl font-semibold text-primary-900 mb-4">
          {t('home.upcoming.reschedule')}
        </h3>
        
        <div className="space-y-4">
          {/* Date selector */}
          <div>
            <label className="block text-sm font-medium text-primary-700 mb-2">
              {t('booking.reschedule.selectDate')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Calendar className="h-5 w-5 text-primary-400" />
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                min={new Date().toISOString().split('T')[0]}
                className="block w-full pl-10 py-3 bg-primary-50 border border-primary-200 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
              />
            </div>
          </div>
          
          {/* Time selector */}
          <div>
            <label className="block text-sm font-medium text-primary-700 mb-2">
              {t('booking.reschedule.selectTime')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Clock className="h-5 w-5 text-primary-400" />
              </div>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="block w-full pl-10 py-3 bg-primary-50 border border-primary-200 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
              >
                {availableTimes.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end space-x-3 mt-6">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 border border-primary-300 rounded-md text-primary-700 hover:bg-primary-50 transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={() => onConfirm(selectedDate, selectedTime)}
            disabled={isLoading}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors flex items-center"
          >
            {isLoading && <Loader size="sm" inline color="white" className="mr-2" />}
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
