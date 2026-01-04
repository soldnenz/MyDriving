import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import Toast from '../_components/ui/Toast';
import useToast from '../_hooks/useToast';
import { useApp } from '../_lib/context';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, refreshUser } = useApp();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // Form state
  const [formData, setFormData] = useState({
    firstName: user?.name.split(' ')[0] || '',
    lastName: user?.name.split(' ')[1] || '',
    email: user?.email || '',
    phone: user?.phone || '',
    vehicle: {
      make: user?.vehicles?.[0]?.make || '',
      model: user?.vehicles?.[0]?.model || '',
      year: user?.vehicles?.[0]?.year || new Date().getFullYear(),
      plate: user?.vehicles?.[0]?.plate || '',
      defaultGearbox: user?.vehicles?.[0]?.gearbox || 'AT'
    },
    locations: user?.locations?.map(l => l.id) || [],
    notifications: {
      inApp: true,
      email: true,
      telegram: false,
      whatsapp: false
    }
  });
  
  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('vehicle.')) {
      const vehicleField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        vehicle: {
          ...prev.vehicle,
          [vehicleField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };
  
  // Handle checkbox changes
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    
    if (name.startsWith('notifications.')) {
      const notificationType = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [notificationType]: checked
        }
      }));
    } else if (name.startsWith('locations.')) {
      const locationId = name.split('.')[1];
      
      if (checked) {
        // Add location if checked
        setFormData(prev => ({
          ...prev,
          locations: [...prev.locations, locationId]
        }));
      } else {
        // Remove location if unchecked
        setFormData(prev => ({
          ...prev,
          locations: prev.locations.filter(id => id !== locationId)
        }));
      }
    }
  };
  
  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // In a real app, we would send the form data to an API
    console.log('Submit profile data:', formData);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Show success message
    showSuccessToast(t('profile.saved'));
  };
  
  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-xl font-semibold text-primary-900 mb-6">
        {t('instructor:header.profile')}
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Personal Information */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-medium text-primary-800 mb-4">
            {t('instructor:profile.personal')}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.name')}
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.surname')}
              </label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.phone')}
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                readOnly
                className="w-full rounded-md border-primary-300 bg-primary-50 text-primary-700 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-primary-500">
                Для изменения номера обратитесь к администратору
              </p>
            </div>
            
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.email')}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
          </div>
        </section>
        
        {/* Vehicle Information */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-medium text-primary-800 mb-4">
            {t('instructor:profile.vehicle')}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vehicle.make" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.make')}
              </label>
              <input
                type="text"
                id="vehicle.make"
                name="vehicle.make"
                value={formData.vehicle.make}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="vehicle.model" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.model')}
              </label>
              <input
                type="text"
                id="vehicle.model"
                name="vehicle.model"
                value={formData.vehicle.model}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="vehicle.year" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.year')}
              </label>
              <input
                type="number"
                id="vehicle.year"
                name="vehicle.year"
                value={formData.vehicle.year}
                onChange={handleChange}
                min="2000"
                max={new Date().getFullYear()}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="vehicle.plate" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.plate')}
              </label>
              <input
                type="text"
                id="vehicle.plate"
                name="vehicle.plate"
                value={formData.vehicle.plate}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            
            <div>
              <label htmlFor="vehicle.defaultGearbox" className="block text-sm font-medium text-primary-700 mb-1">
                {t('instructor:profile.fields.defaultGearbox')}
              </label>
              <select
                id="vehicle.defaultGearbox"
                name="vehicle.defaultGearbox"
                value={formData.vehicle.defaultGearbox}
                onChange={handleChange}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
              >
                <option value="AT">{t('booking.transmission.automatic')}</option>
                <option value="MT">{t('booking.transmission.manual')}</option>
              </select>
            </div>
          </div>
        </section>
        
        {/* Locations */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-medium text-primary-800 mb-4">
            {t('instructor:profile.locations')}
          </h3>
          
          <div className="space-y-3">
            {user?.locations?.map(location => (
              <div key={location.id} className="flex items-center">
                <input
                  type="checkbox"
                  id={`locations.${location.id}`}
                  name={`locations.${location.id}`}
                  checked={formData.locations.includes(location.id)}
                  onChange={handleCheckboxChange}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-primary-300 rounded"
                />
                <label htmlFor={`locations.${location.id}`} className="ml-2 text-primary-700">
                  {location.name} {location.address && `(${location.address})`}
                </label>
              </div>
            ))}
            
            {(!user?.locations || user.locations.length === 0) && (
              <p className="text-primary-500 text-sm">
                Нет доступных локаций
              </p>
            )}
          </div>
        </section>
        
        {/* Notifications */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-medium text-primary-800 mb-4">
            {t('instructor:profile.notifications')}
          </h3>
          
          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="notifications.inApp"
                name="notifications.inApp"
                checked={formData.notifications.inApp}
                onChange={handleCheckboxChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-primary-300 rounded"
              />
              <label htmlFor="notifications.inApp" className="ml-2 text-primary-700">
                {t('instructor:profile.notificationChannels.inApp')}
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="notifications.email"
                name="notifications.email"
                checked={formData.notifications.email}
                onChange={handleCheckboxChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-primary-300 rounded"
              />
              <label htmlFor="notifications.email" className="ml-2 text-primary-700">
                {t('instructor:profile.notificationChannels.email')}
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="notifications.telegram"
                name="notifications.telegram"
                checked={formData.notifications.telegram}
                onChange={handleCheckboxChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-primary-300 rounded"
              />
              <label htmlFor="notifications.telegram" className="ml-2 text-primary-700">
                {t('instructor:profile.notificationChannels.telegram')}
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="notifications.whatsapp"
                name="notifications.whatsapp"
                checked={formData.notifications.whatsapp}
                onChange={handleCheckboxChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-primary-300 rounded"
              />
              <label htmlFor="notifications.whatsapp" className="ml-2 text-primary-700">
                {t('instructor:profile.notificationChannels.whatsapp')}
              </label>
            </div>
          </div>
        </section>
        
        {/* Submit button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-primary-600 text-white font-medium rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            {t('common.save')}
          </button>
        </div>
      </form>
      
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
