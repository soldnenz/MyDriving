import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getAvailability, getLocations, InstructorAvailability as InstructorAvailabilityApi, Location as LocationApi } from '../../../../lib/api/public';
import { createBooking } from '../../../../lib/api/student';
import { useErrorHandler } from '../../../../lib/api/errorHandler';
import { useAlert } from '../../../../contexts/AlertContext';
import { GearboxType } from '../../_types/user';
import { InstructorAvailability } from '../../_types/booking';
import CalendarWeek from '../../_components/ui/CalendarWeek';
import InstructorCard from '../../_components/ui/InstructorCard';
import ConfirmModal from '../../_components/ui/ConfirmModal';
import Toast from '../../_components/ui/Toast';
import TimeFilters from './TimeFilters';
import { ListLoader } from '../../../../components/ui/Loader';

interface ScheduleStepProps {
  selectedGearbox: GearboxType;
  selectedSchool: string | null;
  selectedCity: string | null;
  isPackage: boolean;
  packageId: string | null;
  onComplete: () => void;
  onBack: () => void;
}

type TimeFilter = 'all' | 'morning' | 'day' | 'evening';

export default function ScheduleStep({
  selectedGearbox,
  selectedSchool,
  selectedCity,
  isPackage,
  packageId,
  onComplete,
  onBack
}: ScheduleStepProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { handleError } = useErrorHandler();
  const { showError, showSuccess } = useAlert();
  
  // State
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState<boolean>(true);
  const [instructors, setInstructors] = useState<InstructorAvailability[]>([]);
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, number>>({});
  // Note: loading state removed - availability is loaded on date selection
  const [loadingInstructors, setLoadingInstructors] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  
  // Пример данных об автомобилях инструкторов (в реальном приложении эти данные должны приходить с сервера)
  const carInfo: Record<string, { model: string; year: number; color: string }> = {};
  
  // Locations will come from API response
  const [locations, setLocations] = useState<Array<{ id: string; name: string; address: string }>>([]);
  
  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    instructorId: string;
    instructorName: string;
    time: string;
    endTime?: string;
    price?: number;
    locationName?: string;
    carInfo?: {
      model: string;
      year: number;
      color: string;
    };
  }>({
    open: false,
    instructorId: '',
    instructorName: '',
    time: '',
    price: undefined
  });
  
  // Toast
  const [toast, setToast] = useState<{
    visible: boolean;
    title: string;
    type: 'success' | 'error' | 'info';
  }>({
    visible: false,
    title: '',
    type: 'info'
  });
  
  // Load availability aggregate on mount
  // Note: Backend doesn't have aggregate endpoint, so we'll build it from individual date checks
  // For now, we'll leave it empty and let users select dates to check availability
  useEffect(() => {
    // Don't pre-fetch availability - let users select dates to check
    // This avoids unnecessary API calls and random blocking
    setAvailabilityMap({});
  }, [selectedGearbox, selectedSchool]);
  
  // Load instructors when date is selected
  useEffect(() => {
    if (!selectedDate) return;
    
    const fetchInstructors = async () => {
      try {
        setLoadingInstructors(true);
        setError(null);
        const response = await getAvailability({
          school_id: selectedSchool && selectedSchool !== 'no-school' ? selectedSchool : undefined,
          gearbox: selectedGearbox,
          date: selectedDate,
        });
        
        if (response.success && response.data) {
          // Map API response to component format
          const mappedInstructors: InstructorAvailability[] = response.data.map((item: InstructorAvailabilityApi) => ({
            instructor: {
              id: item.instructor.id,
              name: `${item.instructor.first_name} ${item.instructor.last_name}`,
              firstName: item.instructor.first_name,
              lastName: item.instructor.last_name,
              middleName: item.instructor.middle_name || undefined,
              gearbox: selectedGearbox,
              avatar: item.instructor.avatar_url || undefined,
              rating: (item.instructor as any).rating, // Rating may come from API but not in type
              locationId: (item.instructor as any).location_id || item.location.id,
            },
            priceSingle: item.price_single,
            slots: item.slots,
          }));
          setInstructors(mappedInstructors);
        } else {
          const errorMessage = handleError(response as any);
          showError(errorMessage);
          setError(errorMessage);
        }
      } catch (error) {
        const errorMessage = handleError(error);
        showError(errorMessage);
        setError(errorMessage);
        console.error('Failed to fetch instructors:', error);
      } finally {
        setLoadingInstructors(false);
      }
    };
    
    fetchInstructors();
  }, [selectedDate, selectedGearbox, selectedSchool, selectedCity]);
  
  // Filter slots based on time filter
  const filterSlotsByTime = (slots: string[]): string[] => {
    if (timeFilter === 'all') return slots;
    
    return slots.filter(time => {
      const hour = parseInt(time.split(':')[0], 10);
      
      switch (timeFilter) {
        case 'morning':
          return hour >= 7 && hour < 12;
        case 'day':
          return hour >= 12 && hour < 17;
        case 'evening':
          return hour >= 17 && hour < 21;
        default:
          return true;
      }
    });
  };
  
  // Handle slot selection
  const handleSlotSelect = (instructorId: string, time: string) => {
    const instructor = instructors.find(i => i.instructor.id === instructorId);
    if (!instructor) return;
    
    // Получаем время окончания занятия
    const [hours, minutes] = time.split(':').map(Number);
    const endHours = hours + 1;
    const endTime = `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    
    setConfirmModal({
      open: true,
      instructorId,
      instructorName: instructor.instructor.name,
      time,
      endTime,
      price: isPackage ? undefined : instructor.priceSingle,
      locationName: selectedLocation ? locations.find(loc => loc.id === selectedLocation)?.name : undefined,
      carInfo: carInfo[instructorId as keyof typeof carInfo]
    });
  };
  
  // Handle booking confirmation
  const handleConfirmBooking = async () => {
    try {
      const instructor = instructors.find(i => i.instructor.id === confirmModal.instructorId);
      if (!instructor) {
        showError('Инструктор не найден');
        return;
      }
      
      const locationId = instructor.instructor.locationId || instructor.instructor.id;
      if (!locationId) {
        showError('Локация не найдена');
        return;
      }
      
      const response = await createBooking({
        instructor_id: confirmModal.instructorId,
        school_id: selectedSchool || null,
        location_id: locationId,
        date: selectedDate,
        time: confirmModal.time,
        gearbox: selectedGearbox,
        type_: isPackage ? 'package' : 'single',
        package_id: isPackage ? packageId || null : null,
      });
      
      if (response.success) {
        showSuccess(t('booking.success.created'));
        
        // Close modal
        setConfirmModal(prev => ({ ...prev, open: false }));
        
        // Redirect to dashboard after a short delay
        setTimeout(() => {
          navigate('/cursant');
        }, 1500);
      } else {
        const errorMessage = handleError(response as any);
        showError(errorMessage);
        
        // Check if it's a conflict error (409)
        if (response.code === 'STUDENT_006' || response.code === 'STUDENT_005') {
          // Refresh instructors data
          const refreshResponse = await getAvailability({
            school_id: selectedSchool && selectedSchool !== 'no-school' ? selectedSchool : undefined,
            gearbox: selectedGearbox,
            date: selectedDate,
          });
          
          if (refreshResponse.success && refreshResponse.data) {
            // Extract unique locations from response
            const uniqueLocations = new Map<string, { id: string; name: string; address: string }>();
            refreshResponse.data.forEach((item: InstructorAvailabilityApi) => {
              if (!uniqueLocations.has(item.location.id)) {
                uniqueLocations.set(item.location.id, {
                  id: item.location.id,
                  name: item.location.name,
                  address: item.location.address,
                });
              }
            });
            setLocations(Array.from(uniqueLocations.values()));
            
            const mappedInstructors: InstructorAvailability[] = refreshResponse.data.map((item: InstructorAvailabilityApi) => ({
              instructor: {
                id: item.instructor.id,
                name: `${item.instructor.first_name} ${item.instructor.last_name}`,
                firstName: item.instructor.first_name,
                lastName: item.instructor.last_name,
                middleName: item.instructor.middle_name || undefined,
                gearbox: selectedGearbox,
                avatar: item.instructor.avatar_url || undefined,
                rating: (item.instructor as any).rating, // Rating may come from API but not in type
                locationId: (item.instructor as any).location_id || item.location.id,
              },
              priceSingle: item.price_single,
              slots: item.slots,
            }));
            setInstructors(mappedInstructors);
          }
        }
        
        // Close modal
        setConfirmModal(prev => ({ ...prev, open: false }));
      }
    } catch (error) {
      const errorMessage = handleError(error);
      showError(errorMessage);
      console.error('Failed to create booking:', error);
      
      // Close modal
      setConfirmModal(prev => ({ ...prev, open: false }));
    }
  };
  
  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', { 
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  };
  
  // Load locations when city is selected
  useEffect(() => {
    if (!selectedCity) {
      setLocations([]);
      return;
    }

    const fetchLocations = async () => {
      try {
        const locationsResponse = await getLocations({ city_id: selectedCity });
        if (locationsResponse.success && locationsResponse.data) {
          const locationsList = locationsResponse.data.map((loc: LocationApi) => ({
            id: loc.id,
            name: loc.name,
            address: loc.address,
          }));
          setLocations(locationsList);
        }
      } catch (error) {
        console.error('Failed to fetch locations:', error);
      }
    };

    fetchLocations();
  }, [selectedCity]);

  // Note: Availability map is built dynamically when users select dates
  
  return (
    <div>
      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex justify-between items-center">
          <span>{error}</span>
          <button 
            onClick={() => window.location.reload()}
            className="text-red-700 font-medium hover:underline"
          >
            {t('common.retry')}
          </button>
        </div>
      )}
      
      {/* Time filters */}
      <div className="mb-6">
        <TimeFilters 
          value={timeFilter} 
          onChange={setTimeFilter} 
          showOnlyAvailable={showOnlyAvailable}
          onToggleAvailable={() => setShowOnlyAvailable(!showOnlyAvailable)}
        />
      </div>
      
      {/* Calendar */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-primary-900 mb-3">
          {t('booking.schedule.selectDay')}
        </h3>
        
        <CalendarWeek
          value={selectedDate}
          onChange={setSelectedDate}
          busyMap={availabilityMap} // Передаем количество слотов для каждой даты
          className="mb-2"
        />
        
        {selectedDate && (
          <p className="text-sm text-primary-600 mt-2">
            {t('booking.schedule.selected')} {formatDate(selectedDate)}
          </p>
        )}
      </div>
      
      {/* Instructors list */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-medium text-primary-900">
            {selectedDate ? t('booking.schedule.availableInstructors') : t('booking.schedule.selectDateForInstructors')}
          </h3>
          
          {/* Location selector */}
          {locations.length > 0 && (
            <div className="w-64">
              <select
                id="location"
                value={selectedLocation || ''}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="block w-full rounded-md border border-primary-300 py-2 px-3 text-sm text-primary-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                <option value="">{t('booking.schedule.allLocations')}</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        
        {loadingInstructors ? (
          <ListLoader count={2} />
        ) : selectedDate && instructors.length === 0 ? (
          <div className="p-8 border border-primary-200 rounded-lg bg-primary-50 text-center">
            <p className="text-primary-700">
              {t('booking.schedule.noSlotsAvailable')}
            </p>
          </div>
        ) : selectedDate && instructors.length > 0 ? (
          <div className="space-y-4">
            {instructors
              .filter(instructor => {
                // Фильтрация по локации
                if (selectedLocation && instructor.instructor.locationId !== selectedLocation) {
                  return false;
                }
                
                // Фильтрация по наличию свободных слотов после применения фильтра времени
                const filteredSlots = filterSlotsByTime(instructor.slots);
                if (showOnlyAvailable && filteredSlots.length === 0) {
                  return false;
                }
                
                return true;
              })
              .map(instructor => {
                const filteredSlots = filterSlotsByTime(instructor.slots);
                const instructorLocation = locations.find(loc => loc.id === instructor.instructor.locationId);
                
                return (
                  <InstructorCard
                    key={instructor.instructor.id}
                    instructor={instructor.instructor}
                    priceSingle={instructor.priceSingle}
                    slots={filteredSlots}
                    onPickSlot={(time) => handleSlotSelect(instructor.instructor.id, time)}
                    isPackage={isPackage}
                    carInfo={carInfo[instructor.instructor.id as keyof typeof carInfo]}
                    location={instructorLocation}
                  />
                );
              })
            }
            
            {/* Если после фильтрации не осталось инструкторов */}
            {instructors.filter(instructor => {
              const filteredSlots = filterSlotsByTime(instructor.slots);
              return (!selectedLocation || instructor.instructor.locationId === selectedLocation) && 
                     (!showOnlyAvailable || filteredSlots.length > 0);
            }).length === 0 && (
              <div className="p-8 border border-primary-200 rounded-lg bg-primary-50 text-center">
                <p className="text-primary-700">
                  {showOnlyAvailable 
                    ? t('booking.schedule.noSlotsWithFilters')
                    : t('booking.schedule.noInstructorsWithFilters')}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
      
      {/* Back button */}
      <div className="mt-8">
        <button
          onClick={onBack}
          className="px-6 py-3 text-primary-700 font-medium"
        >
          {t('common.back')}
        </button>
      </div>
      
      {/* Confirmation modal */}
      <ConfirmModal
        open={confirmModal.open}
        onClose={() => setConfirmModal(prev => ({ ...prev, open: false }))}
        details={{
          date: selectedDate,
          time: confirmModal.time,
          endTime: confirmModal.endTime,
          instructorName: confirmModal.instructorName,
          gearbox: selectedGearbox,
          price: confirmModal.price,
          isPackage,
          locationName: confirmModal.locationName,
          carInfo: confirmModal.carInfo
        }}
        onConfirm={handleConfirmBooking}
        loading={false}
      />
      
      {/* Toast */}
      {toast.visible && (
        <Toast
          type={toast.type}
          title={toast.title}
          onClose={() => setToast(prev => ({ ...prev, visible: false }))}
        />
      )}
    </div>
  );
}
