нетimport React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import Toast from '../_components/ui/Toast';
import useToast from '../_hooks/useToast';
import { getInstructorPricing, updateInstructorPricing } from '../_lib/api';
import { InstructorPricing, LocationPricing } from '../_types/pricing';
import { useApp } from '../_lib/context';

export default function PricingPage() {
  const { t } = useTranslation();
  const { user } = useApp();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // State
  const [pricing, setPricing] = useState<InstructorPricing>({
    base: { AT: 0, MT: 0 },
    perLocation: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useLocationPricing, setUseLocationPricing] = useState(false);
  
  // Validation constants
  const MIN_PRICE = 1000;
  const MAX_PRICE = 50000;
  const PRICE_STEP = 100;
  
  // Load pricing data
  useEffect(() => {
    const fetchPricing = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await getInstructorPricing();
        setPricing(data);
        setUseLocationPricing(!!data.perLocation && data.perLocation.length > 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.action'));
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPricing();
  }, [t]);
  
  // Update base prices
  const handleUpdateBasePrice = (type: 'AT' | 'MT', value: number) => {
    setPricing(prev => ({
      ...prev,
      base: {
        ...prev.base,
        [type]: value
      }
    }));
  };
  
  // Update location prices
  const handleUpdateLocationPrice = (locationId: string, type: 'AT' | 'MT', value: number) => {
    setPricing(prev => ({
      ...prev,
      perLocation: prev.perLocation?.map(loc => {
        if (loc.location.id === locationId) {
          return {
            ...loc,
            [type]: value
          };
        }
        return loc;
      }) || []
    }));
  };
  
  // Toggle location pricing
  const handleToggleLocationPricing = () => {
    const newValue = !useLocationPricing;
    setUseLocationPricing(newValue);
    
    if (newValue && (!pricing.perLocation || pricing.perLocation.length === 0)) {
      // Initialize per location pricing using base prices
      const perLocation = user?.locations?.map(loc => ({
        location: loc,
        AT: pricing.base.AT,
        MT: pricing.base.MT
      })) || [];
      
      setPricing(prev => ({
        ...prev,
        perLocation
      }));
    }
  };
  
  // Save pricing
  const handleSave = async () => {
    try {
      const dataToSave = {
        ...pricing,
        // Only include perLocation if using location pricing
        perLocation: useLocationPricing ? pricing.perLocation : undefined
      };
      
      await updateInstructorPricing(dataToSave);
      showSuccessToast(t('instructor:messages.pricing_saved'));
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  // Validate if pricing is within bounds
  const isPriceValid = (price: number): boolean => {
    return price >= MIN_PRICE && price <= MAX_PRICE && price % PRICE_STEP === 0;
  };
  
  // Check if all prices are valid
  const areAllPricesValid = (): boolean => {
    // Check base prices
    if (!isPriceValid(pricing.base.AT) || !isPriceValid(pricing.base.MT)) {
      return false;
    }
    
    // Check location prices if using them
    if (useLocationPricing && pricing.perLocation) {
      return pricing.perLocation.every(loc => 
        isPriceValid(loc.AT) && isPriceValid(loc.MT)
      );
    }
    
    return true;
  };
  
  return (
    <div>
      <h2 className="text-xl font-semibold text-primary-900 mb-6">
        {t('instructor:header.pricing')}
      </h2>
      
      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center mb-6">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      
      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
          <div className="h-8 bg-primary-100 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            <div className="h-16 bg-primary-50 rounded"></div>
            <div className="h-16 bg-primary-50 rounded"></div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm p-6">
          {/* Base pricing */}
          <h3 className="text-lg font-medium text-primary-800 mb-4">
            Базовые цены
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* AT price */}
            <div>
              <label className="block text-sm font-medium text-primary-700 mb-2">
                {t('instructor:pricing.automaticTransmission')}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={pricing.base.AT}
                  onChange={(e) => handleUpdateBasePrice('AT', parseInt(e.target.value) || 0)}
                  min={MIN_PRICE}
                  max={MAX_PRICE}
                  step={PRICE_STEP}
                  className={`w-full rounded-md pr-10 ${
                    isPriceValid(pricing.base.AT) 
                      ? 'border-primary-300 focus:border-primary-500 focus:ring-primary-500'
                      : 'border-red-300 focus:border-red-500 focus:ring-red-500'
                  }`}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <span className="text-gray-500">₸</span>
                </div>
              </div>
              
              {!isPriceValid(pricing.base.AT) && (
                <p className="mt-1 text-xs text-red-600">
                  {t('instructor:pricing.validation.min', { min: MIN_PRICE })} •&nbsp;
                  {t('instructor:pricing.validation.max', { max: MAX_PRICE })} •&nbsp;
                  {t('instructor:pricing.validation.step', { step: PRICE_STEP })}
                </p>
              )}
            </div>
            
            {/* MT price */}
            <div>
              <label className="block text-sm font-medium text-primary-700 mb-2">
                {t('instructor:pricing.manualTransmission')}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={pricing.base.MT}
                  onChange={(e) => handleUpdateBasePrice('MT', parseInt(e.target.value) || 0)}
                  min={MIN_PRICE}
                  max={MAX_PRICE}
                  step={PRICE_STEP}
                  className={`w-full rounded-md pr-10 ${
                    isPriceValid(pricing.base.MT) 
                      ? 'border-primary-300 focus:border-primary-500 focus:ring-primary-500'
                      : 'border-red-300 focus:border-red-500 focus:ring-red-500'
                  }`}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <span className="text-gray-500">₸</span>
                </div>
              </div>
              
              {!isPriceValid(pricing.base.MT) && (
                <p className="mt-1 text-xs text-red-600">
                  {t('instructor:pricing.validation.min', { min: MIN_PRICE })} •&nbsp;
                  {t('instructor:pricing.validation.max', { max: MAX_PRICE })} •&nbsp;
                  {t('instructor:pricing.validation.step', { step: PRICE_STEP })}
                </p>
              )}
            </div>
          </div>
          
          {/* Per location pricing toggle */}
          <div className="mb-6">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={useLocationPricing}
                onChange={handleToggleLocationPricing}
                className="rounded text-primary-600 focus:ring-primary-500"
              />
              <span className="text-primary-800 font-medium">
                {t('instructor:pricing.perLocation')}
              </span>
            </label>
          </div>
          
          {/* Per location pricing */}
          {useLocationPricing && (
            <div className="mb-8">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-primary-200">
                  <thead className="bg-primary-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-primary-700 uppercase tracking-wider">
                        {t('instructor:pricing.location')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-primary-700 uppercase tracking-wider">
                        {t('instructor:pricing.automaticTransmission')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-primary-700 uppercase tracking-wider">
                        {t('instructor:pricing.manualTransmission')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-primary-100">
                    {pricing.perLocation?.map(locPrice => (
                      <tr key={locPrice.location.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-primary-900">
                            {locPrice.location.name}
                          </div>
                          <div className="text-xs text-primary-600">
                            {locPrice.location.address}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="relative">
                            <input
                              type="number"
                              value={locPrice.AT}
                              onChange={(e) => handleUpdateLocationPrice(
                                locPrice.location.id, 
                                'AT', 
                                parseInt(e.target.value) || 0
                              )}
                              min={MIN_PRICE}
                              max={MAX_PRICE}
                              step={PRICE_STEP}
                              className={`w-32 rounded-md pr-10 ${
                                isPriceValid(locPrice.AT) 
                                  ? 'border-primary-300 focus:border-primary-500 focus:ring-primary-500'
                                  : 'border-red-300 focus:border-red-500 focus:ring-red-500'
                              }`}
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                              <span className="text-gray-500">₸</span>
                            </div>
                          </div>
                          
                          {!isPriceValid(locPrice.AT) && (
                            <p className="mt-1 text-xs text-red-600">
                              {t('instructor:pricing.validation.step', { step: PRICE_STEP })}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="relative">
                            <input
                              type="number"
                              value={locPrice.MT}
                              onChange={(e) => handleUpdateLocationPrice(
                                locPrice.location.id, 
                                'MT', 
                                parseInt(e.target.value) || 0
                              )}
                              min={MIN_PRICE}
                              max={MAX_PRICE}
                              step={PRICE_STEP}
                              className={`w-32 rounded-md pr-10 ${
                                isPriceValid(locPrice.MT) 
                                  ? 'border-primary-300 focus:border-primary-500 focus:ring-primary-500'
                                  : 'border-red-300 focus:border-red-500 focus:ring-red-500'
                              }`}
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                              <span className="text-gray-500">₸</span>
                            </div>
                          </div>
                          
                          {!isPriceValid(locPrice.MT) && (
                            <p className="mt-1 text-xs text-red-600">
                              {t('instructor:pricing.validation.step', { step: PRICE_STEP })}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          
          {/* Save button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={!areAllPricesValid()}
              className={`px-6 py-2.5 font-medium rounded-md ${
                areAllPricesValid()
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'bg-primary-300 text-white cursor-not-allowed'
              }`}
            >
              {t('common.save')}
            </button>
          </div>
        </div>
      )}
      
      {/* Toast notification */}
      <Toast 
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}
