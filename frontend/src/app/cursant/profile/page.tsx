import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { InfoIcon } from 'lucide-react';
import { getProfile, updateProfile } from '../../../lib/api/student';
import { useErrorHandler } from '../../../lib/api/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';
import { mapUserToDisplay } from '../_lib/utils';
import { GearboxType } from '../_types/user';
import Banner from '../_components/ui/Banner';
import { Loader } from '../../../components/ui/Loader';

export default function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  // Form state
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    phone: '',
    preferredGearbox: 'AT' as GearboxType
  });
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  const { handleError } = useErrorHandler();
  const { showError, showSuccess } = useAlert();
  
  // Load user data
  React.useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await getProfile();
        
        if (response.success && response.data) {
          const userDisplay = mapUserToDisplay(response.data);
          setFormData({
            firstName: userDisplay.firstName,
            lastName: userDisplay.lastName,
            middleName: userDisplay.middleName || '',
            phone: userDisplay.phone,
            preferredGearbox: userDisplay.preferredGearbox
          });
        } else {
          const errorMessage = handleError(response as any);
          showError(errorMessage);
          setError(errorMessage);
        }
      } catch (err) {
        const errorMessage = handleError(err);
        showError(errorMessage);
        setError(errorMessage);
        console.error('Error fetching user data:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserData();
  }, []);
  
  // Handle form submit
  // Note: Profile updates are disabled by backend policy (STUDENT_009)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // По политике безопасности изменение профиля запрещено
    // Показываем информационное сообщение
    const errorMessage = t('errors.codes.STUDENT_009') || 'Изменение профиля запрещено. По политике безопасности профиль нельзя изменять после регистрации. Обратитесь в поддержку, если необходимо изменить данные.';
    showError(errorMessage);
    setError(errorMessage);
    
    // Не отправляем запрос, так как он всегда вернет ошибку 403
    // Если в будущем политика изменится, можно раскомментировать код ниже
    /*
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);
      
      const response = await updateProfile({
        first_name: formData.firstName || null,
        last_name: formData.lastName || null,
        middle_name: formData.middleName || null,
        email: null, // Email update not supported for students
      });
      
      if (response.success) {
        showSuccess(t('profile.saveSuccess'));
        setSuccessMessage(t('profile.saveSuccess'));
        
        // Hide success message after 3 seconds
        setTimeout(() => {
          setSuccessMessage(null);
        }, 3000);
      } else {
        const errorMessage = handleError(response as any);
        showError(errorMessage);
        setError(errorMessage);
      }
    } catch (err) {
      const errorMessage = handleError(err);
      showError(errorMessage);
      setError(errorMessage);
      console.error('Error saving user data:', err);
    } finally {
      setSaving(false);
    }
    */
  };
  
  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle logout
  const handleLogout = () => {
    // In a real app, we would call a logout API
    navigate('/auth');
  };
  
  // If loading
  if (loading) {
    return (
      <div className="space-y-6 max-w-lg mx-auto">
        <div className="h-8 w-40 bg-primary-100 animate-pulse rounded-lg mb-6"></div>
        
        <div className="space-y-2">
          <div className="h-5 w-20 bg-primary-100 animate-pulse rounded"></div>
          <div className="h-12 w-full bg-primary-100 animate-pulse rounded-lg"></div>
        </div>
        
        <div className="space-y-2">
          <div className="h-5 w-20 bg-primary-100 animate-pulse rounded"></div>
          <div className="h-12 w-full bg-primary-100 animate-pulse rounded-lg"></div>
        </div>
        
        <div className="space-y-2">
          <div className="h-5 w-20 bg-primary-100 animate-pulse rounded"></div>
          <div className="h-12 w-full bg-primary-100 animate-pulse rounded-lg"></div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-primary-900 mb-6">
        {t('profile.title')}
      </h1>
      
      {/* Error banner */}
      {error && (
        <Banner 
          type="error" 
          title={error}
          className="mb-6"
        />
      )}
      
      {/* Success message */}
      {successMessage && (
        <Banner 
          type="success" 
          title={successMessage}
          className="mb-6"
        />
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Last name */}
        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-primary-700 mb-1">
            {t('profile.fields.lastName')}
          </label>
          <input
            type="text"
            id="lastName"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            className="block w-full px-4 py-3 bg-white border border-primary-300 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
            disabled={saving}
          />
        </div>
        
        {/* First name */}
        <div>
          <label htmlFor="firstName" className="block text-sm font-medium text-primary-700 mb-1">
            {t('profile.fields.firstName')}
          </label>
          <input
            type="text"
            id="firstName"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            className="block w-full px-4 py-3 bg-white border border-primary-300 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
            disabled={saving}
          />
        </div>
        
        {/* Middle name */}
        <div>
          <label htmlFor="middleName" className="block text-sm font-medium text-primary-700 mb-1">
            {t('profile.fields.middleName')}
            <span className="text-primary-400 ml-1">
              ({t('profile.fields.optional')})
            </span>
          </label>
          <input
            type="text"
            id="middleName"
            name="middleName"
            value={formData.middleName}
            onChange={handleChange}
            className="block w-full px-4 py-3 bg-white border border-primary-300 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
            disabled={saving}
          />
        </div>
        
        {/* Phone */}
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-primary-700 mb-1">
            {t('profile.fields.phone')}
          </label>
          <input
            type="text"
            id="phone"
            name="phone"
            value={formData.phone}
            className="block w-full px-4 py-3 bg-white border border-primary-300 rounded-lg text-primary-500"
            disabled={true}
            readOnly
          />
          <p className="text-xs text-primary-500 mt-1">
            {t('profile.phoneReadOnly')}
          </p>
        </div>
        
        {/* Preferred gearbox */}
        <div>
          <label htmlFor="preferredGearbox" className="block text-sm font-medium text-primary-700 mb-1">
            {t('profile.fields.preferredGearbox')}
          </label>
          <select
            id="preferredGearbox"
            name="preferredGearbox"
            value={formData.preferredGearbox}
            onChange={handleChange}
            className="block w-full px-4 py-3 bg-white border border-primary-300 rounded-lg focus:ring focus:ring-primary-200 focus:border-primary-400 focus:outline-none"
            disabled={saving}
          >
            <option value="AT">{t('common.gearbox.automatic')}</option>
            <option value="MT">{t('common.gearbox.manual')}</option>
          </select>
        </div>
        
        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row sm:justify-between pt-4 gap-4">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 bg-gradient-primary text-white rounded-lg font-medium hover:shadow-md transition-all disabled:bg-primary-300 disabled:cursor-not-allowed"
            disabled={saving}
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <Loader size="sm" inline color="white" />
                {t('common.saving')}
              </span>
            ) : t('profile.saveButton')}
          </button>
          
          <button
            type="button"
            onClick={handleLogout}
            className="w-full sm:w-auto px-6 py-3 border border-primary-300 text-primary-700 rounded-lg font-medium hover:bg-primary-50 transition-colors"
            disabled={saving}
          >
            {t('profile.logoutButton')}
          </button>
        </div>
      </form>
    </div>
  );
}
