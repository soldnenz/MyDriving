import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import i18n from '../../../i18n';
import WizardStepHeader from '../_components/ui/WizardStepHeader';
import GearboxSelect from '../_components/ui/GearboxSelect';
import SchoolSelect from '../_components/ui/SchoolSelect';
import CitySelect from '../_components/ui/CitySelect';
import { getSchools, getPackages, getPricingRange, getCities } from '../../../lib/api/public';
import { useErrorHandler } from '../../../lib/api/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';
import { GearboxType } from '../_types/user';
// Import the schedule step component
import ScheduleStep from './components/ScheduleStep';

export default function BookPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  // Step state
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  
  // Form state for step 1
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [selectedGearbox, setSelectedGearbox] = useState<GearboxType | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<string | null>(null);
  const [cities, setCities] = useState<Array<{id: string, name: string}>>([]);
  const [schools, setSchools] = useState<Array<{id: string, name: string}>>([]);
  const [loading, setLoading] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  
  // Form state for step 2
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [isSingleBooking, setIsSingleBooking] = useState(false);
  const [packages, setPackages] = useState<any[]>([]);
  const [priceRange, setPriceRange] = useState<{min: number, max: number}>({min: 0, max: 0});
  
  const { handleError } = useErrorHandler();
  const { showError } = useAlert();
  
  // Load cities on mount
  React.useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        const response = await getCities();
        if (response.success && response.data) {
          // Get current language from i18n
          const currentLang = i18n.language || 'ru';
          const citiesList = response.data.map(city => ({
            id: city.id,
            // Use name_kz for Kazakh, name_ru for Russian
            name: currentLang === 'kz' ? city.name_kz : city.name_ru,
          }));
          setCities(citiesList);
        } else {
          const errorMessage = handleError(response as any);
          showError(errorMessage);
        }
      } catch (error) {
        const errorMessage = handleError(error);
        showError(errorMessage);
        console.error('Failed to fetch cities:', error);
      } finally {
        setLoadingCities(false);
      }
    };
    
    fetchCities();
  }, []);

  // Load schools when city is selected
  React.useEffect(() => {
    const fetchSchools = async () => {
      if (!selectedCity) {
        setSchools([]);
        setSelectedSchool(null);
        return;
      }

      try {
        setLoading(true);
        const response = await getSchools();
        if (response.success && response.data) {
          // Filter schools by city if needed
          // Note: API might need to support city_id filter, for now we show all schools
          const schoolsList = response.data.map(school => ({
            id: school.id,
            name: school.name,
          }));
          setSchools(schoolsList);
        } else {
          const errorMessage = handleError(response as any);
          showError(errorMessage);
        }
      } catch (error) {
        const errorMessage = handleError(error);
        showError(errorMessage);
        console.error('Failed to fetch schools:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSchools();
  }, [selectedCity]);
  
  // Load packages when step changes to 2
  React.useEffect(() => {
    if (currentStep === 2 && selectedGearbox && selectedSchool) {
      const fetchPackages = async () => {
        try {
          setLoading(true);
          // Fetch packages - не отправляем school_id если это "no-school"
          const packagesResponse = await getPackages({
            school_id: selectedSchool && selectedSchool !== 'no-school' ? selectedSchool : undefined,
            gearbox: selectedGearbox,
          });
          
          if (packagesResponse.success && packagesResponse.data) {
            // Map API packages to display format
            const packagesList = packagesResponse.data.map(pkg => ({
              id: pkg.id,
              name: pkg.name,
              lessons: pkg.lessons_count,
              validDays: pkg.valid_days,
              price: pkg.price,
              gearbox: pkg.gearbox,
            }));
            setPackages(packagesList);
          } else {
            const errorMessage = handleError(packagesResponse as any);
            showError(errorMessage);
          }
          
          // Fetch price range for single bookings - не отправляем school_id если это "no-school"
          const priceRangeResponse = await getPricingRange({
            school_id: selectedSchool && selectedSchool !== 'no-school' ? selectedSchool : undefined,
            gearbox: selectedGearbox,
          });
          
          if (priceRangeResponse.success && priceRangeResponse.data) {
            setPriceRange(priceRangeResponse.data);
          } else {
            const errorMessage = handleError(priceRangeResponse as any);
            showError(errorMessage);
          }
        } catch (error) {
          const errorMessage = handleError(error);
          showError(errorMessage);
          console.error('Failed to fetch packages:', error);
        } finally {
          setLoading(false);
        }
      };
      
      fetchPackages();
    }
  }, [currentStep, selectedGearbox, selectedSchool]);

  // Handle next step
  const handleNextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      // Submit form
      navigate('/cursant');
    }
  };
  
  // Handle back
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      navigate('/cursant');
    }
  };
  
  // Check if can proceed based on current step
  const canProceed = currentStep === 1 
    ? selectedCity !== null && selectedGearbox !== null && selectedSchool !== null
    : currentStep === 2 
      ? selectedPackageId !== null || isSingleBooking
      : true;
  
  return (
    <div className="max-w-md mx-auto">
      <WizardStepHeader 
        currentStep={currentStep} 
        totalSteps={totalSteps} 
      />
      
      {currentStep === 1 && (
        <div className="mt-8">
          <h1 className="text-2xl font-bold text-primary-900 mb-6">
            {t('booking.step1.title')}
          </h1>
          
          <div className="space-y-6">
            {/* City selection */}
            <div>
              <label className="block text-sm font-medium text-primary-700 mb-2">
                {t('booking.step1.cityLabel')}
              </label>
              <CitySelect 
                value={selectedCity} 
                onChange={setSelectedCity} 
                options={cities}
                isLoading={loadingCities}
              />
            </div>

            {/* Gearbox selection */}
            <div>
              <label className="block text-sm font-medium text-primary-700 mb-2">
                {t('booking.step1.gearboxLabel')}
              </label>
              <GearboxSelect 
                value={selectedGearbox} 
                onChange={setSelectedGearbox} 
              />
            </div>
            
            {/* School selection */}
            <div>
              <label className="block text-sm font-medium text-primary-700 mb-2">
                {t('booking.step1.schoolLabel')}
              </label>
              <SchoolSelect 
                value={selectedSchool} 
                onChange={setSelectedSchool} 
                options={schools}
                isLoading={loading}
                disabled={!selectedCity}
              />
            </div>
          </div>
        </div>
      )}
      
      {currentStep === 2 && (
        <div className="mt-8">
          <h1 className="text-2xl font-bold text-primary-900 mb-6">
            {t('booking.wizard.steps.2')}
          </h1>
          
          {loading ? (
            <div className="space-y-4">
              <div className="h-40 bg-primary-100 animate-pulse rounded-lg"></div>
              <div className="h-40 bg-primary-100 animate-pulse rounded-lg"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Packages */}
              {packages.length > 0 && (
                <div className="space-y-4">
                  {packages.map(pkg => (
                    <div 
                      key={pkg.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedPackageId === pkg.id 
                          ? 'border-primary-500 bg-primary-50 shadow-sm' 
                          : 'border-primary-200 hover:border-primary-300'
                      }`}
                      onClick={() => {
                        setSelectedPackageId(pkg.id);
                        setIsSingleBooking(false);
                      }}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold text-lg text-primary-900">{pkg.name}</h3>
                          <p className="text-primary-700">
                            {pkg.lessons} {t('booking.package.lessons')} • {t('booking.package.validDays', { days: pkg.validDays })}
                          </p>
                          <p className="text-primary-600 mt-1">
                            {Math.round(pkg.price / pkg.lessons).toLocaleString()} ₸ {t('booking.package.pricePerLesson')}
                          </p>
                        </div>
                        <div>
                          <span className="text-xl font-bold text-primary-900">{pkg.price.toLocaleString()} ₸</span>
                          <button 
                            className={`block mt-2 px-4 py-2 rounded-lg text-sm font-medium ${
                              selectedPackageId === pkg.id 
                                ? 'bg-gradient-primary text-white' 
                                : 'border border-primary-300 text-primary-700'
                            }`}
                          >
                            {selectedPackageId === pkg.id ? t('booking.package.selected') : t('booking.package.select')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Divider */}
              {packages.length > 0 && (
                <div className="flex items-center my-6">
                  <div className="flex-1 border-t border-primary-200"></div>
                  <div className="px-4 text-primary-500 text-sm">или</div>
                  <div className="flex-1 border-t border-primary-200"></div>
                </div>
              )}
              
              {/* Single booking */}
              <div 
                className={`p-4 border rounded-lg cursor-pointer transition-all ${
                  isSingleBooking 
                    ? 'border-primary-500 bg-primary-50 shadow-sm' 
                    : 'border-primary-200 hover:border-primary-300'
                }`}
                onClick={() => {
                  setIsSingleBooking(true);
                  setSelectedPackageId(null);
                }}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-lg text-primary-900">{t('booking.single.title')}</h3>
                    <p className="text-primary-700">
                      {t('booking.single.priceRange', { min: priceRange.min.toLocaleString(), max: priceRange.max.toLocaleString() })}
                    </p>
                    <p className="text-primary-500 text-sm mt-1">
                      {t('booking.single.priceNote')}
                    </p>
                  </div>
                  <div>
                    <button 
                      className={`block mt-2 px-4 py-2 rounded-lg text-sm font-medium ${
                        isSingleBooking 
                          ? 'bg-gradient-primary text-white' 
                          : 'border border-primary-300 text-primary-700'
                      }`}
                    >
                      {isSingleBooking ? t('booking.single.selected') : t('booking.single.select')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      {currentStep === 3 && (
        <div className="mt-8">
          <h1 className="text-2xl font-bold text-primary-900 mb-2">
            {t('booking.wizard.steps.3')}
          </h1>
          
          <p className="text-primary-600 mb-6">
            {t('booking.schedule.selectDayInstructor')}
          </p>
          
          <ScheduleStep 
            selectedGearbox={selectedGearbox!}
            selectedSchool={selectedSchool}
            selectedCity={selectedCity}
            isPackage={!isSingleBooking}
            packageId={selectedPackageId}
            onComplete={handleNextStep}
            onBack={handleBack}
          />
        </div>
      )}
      
      {/* Navigation buttons - hide on step 3 */}
      {currentStep < 3 && (
        <div className="mt-8 flex justify-between">
          <button
            onClick={handleBack}
            className="px-6 py-3 text-primary-700 font-medium"
          >
            {t('common.back')}
          </button>
          
          <button
            onClick={handleNextStep}
            disabled={!canProceed}
            className={`px-6 py-3 rounded-lg font-medium ${
              canProceed 
                ? 'bg-gradient-primary text-white hover:shadow-md' 
                : 'bg-primary-300 text-white cursor-not-allowed'
            }`}
          >
            {t('common.next')}
          </button>
        </div>
      )}
    </div>
  );
}