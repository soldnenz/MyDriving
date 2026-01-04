import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Plus, Trash2, Clock, Calendar, MapPin, Save } from 'lucide-react';
import Toast from '../_components/ui/Toast';
import useToast from '../_hooks/useToast';
import { getInstructorAvailability, saveAvailabilityRules, saveExceptions } from '../_lib/api';
import { RRule, Exception } from '../_types/availability';
import { useApp } from '../_lib/context';

export default function AvailabilityPage() {
  const { t } = useTranslation('instructor');
  const { user } = useApp();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // State
  const [rules, setRules] = useState<RRule[]>([]);
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'recurring' | 'exceptions'>('recurring');
  const [isSaving, setIsSaving] = useState(false);
  
  // Load availability data
  useEffect(() => {
    const fetchAvailability = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await getInstructorAvailability();
        setRules(data.rules);
        setExceptions(data.exceptions);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.action'));
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAvailability();
  }, [t]);
  
  // Add a new rule
  const handleAddRule = () => {
    const newRule: RRule = {
      id: `rule-${Date.now()}`,
      byWeekday: [1, 3, 5], // Mon, Wed, Fri
      timeFrom: '09:00',
      timeTo: '13:00',
      dtStart: new Date().toISOString().split('T')[0],
      location: user?.locations?.[0]
    };
    
    setRules([...rules, newRule]);
  };
  
  // Remove a rule
  const handleRemoveRule = (id: string) => {
    setRules(rules.filter(rule => rule.id !== id));
  };
  
  // Update a rule
  const handleUpdateRule = (id: string, field: keyof RRule, value: any) => {
    setRules(rules.map(rule => {
      if (rule.id === id) {
        return { ...rule, [field]: value };
      }
      return rule;
    }));
  };
  
  // Add a new exception
  const handleAddException = () => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    
    const newException: Exception = {
      id: `exception-${Date.now()}`,
      dateFrom: today.toISOString().split('T')[0],
      dateTo: tomorrow.toISOString().split('T')[0],
      reason: ''
    };
    
    setExceptions([...exceptions, newException]);
  };
  
  // Remove an exception
  const handleRemoveException = (id: string) => {
    setExceptions(exceptions.filter(exception => exception.id !== id));
  };
  
  // Update an exception
  const handleUpdateException = (id: string, field: keyof Exception, value: any) => {
    setExceptions(exceptions.map(exception => {
      if (exception.id === id) {
        return { ...exception, [field]: value };
      }
      return exception;
    }));
  };
  
  // Save changes
  const handleSaveRules = async () => {
    setIsSaving(true);
    try {
      await saveAvailabilityRules(rules);
      showSuccessToast('Расписание доступности сохранено');
    } catch (err) {
      showErrorToast('Ошибка при сохранении правил');
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleSaveExceptions = async () => {
    setIsSaving(true);
    try {
      await saveExceptions(exceptions);
      showSuccessToast('Исключения сохранены');
    } catch (err) {
      showErrorToast('Ошибка при сохранении исключений');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Render weekday checkbox
  const renderWeekdayCheckbox = (rule: RRule, day: number, label: string) => {
    const isChecked = rule.byWeekday.includes(day);
    
    return (
      <label className={`flex items-center justify-center p-2 rounded-lg cursor-pointer transition-colors ${
        isChecked 
          ? 'bg-primary-600 text-white' 
          : 'bg-primary-50 text-primary-700 hover:bg-primary-100'
      }`}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => {
            const newByWeekday = isChecked
              ? rule.byWeekday.filter(d => d !== day)
              : [...rule.byWeekday, day].sort();
            handleUpdateRule(rule.id, 'byWeekday', newByWeekday);
          }}
          className="sr-only"
        />
        <span className="text-sm font-medium">{label}</span>
      </label>
    );
  };
  
  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-900 mb-2">
          {t('availability.title')}
        </h1>
        <p className="text-primary-600">
          {t('availability.description')}
        </p>
      </div>
      
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg p-4 shadow-sm border border-primary-100">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-primary-600">{t('availability.stats.activeRules')}</p>
              <p className="text-2xl font-bold text-primary-900">{rules.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-sm border border-primary-100">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Calendar className="h-5 w-5 text-orange-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-primary-600">{t('availability.stats.exceptions')}</p>
              <p className="text-2xl font-bold text-primary-900">{exceptions.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-sm border border-primary-100">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <MapPin className="h-5 w-5 text-green-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-primary-600">{t('availability.stats.locations')}</p>
              <p className="text-2xl font-bold text-primary-900">{user?.locations?.length || 0}</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="flex space-x-1 bg-primary-50 p-1 rounded-lg mb-8">
        <button
          className={`flex-1 px-4 py-3 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'recurring'
              ? 'bg-white text-primary-900 shadow-sm'
              : 'text-primary-600 hover:text-primary-800'
          }`}
          onClick={() => setActiveTab('recurring')}
        >
          <Clock className="h-4 w-4 inline mr-2" />
          {t('availability.recurring')}
        </button>
        
        <button
          className={`flex-1 px-4 py-3 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'exceptions'
              ? 'bg-white text-primary-900 shadow-sm'
              : 'text-primary-600 hover:text-primary-800'
          }`}
          onClick={() => setActiveTab('exceptions')}
        >
          <Calendar className="h-4 w-4 inline mr-2" />
          {t('availability.exceptions')}
        </button>
      </div>
      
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
            <div className="h-24 bg-primary-50 rounded"></div>
            <div className="h-24 bg-primary-50 rounded"></div>
          </div>
        </div>
      ) : activeTab === 'recurring' ? (
        <div className="space-y-6">
          {/* Rules List */}
          {rules.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
              <Clock className="h-12 w-12 text-primary-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-primary-900 mb-2">
                {t('availability.emptyRules')}
              </h3>
              <p className="text-primary-600 mb-6">
                {t('availability.emptyRulesDescription')}
              </p>
              <button
                onClick={handleAddRule}
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('availability.createFirstRule')}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {rules.map((rule, index) => (
                <div key={rule.id} className="bg-white rounded-lg shadow-sm border border-primary-100 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-sm font-medium text-primary-700">{index + 1}</span>
                      </div>
                      <div>
                        <h4 className="font-medium text-primary-900">{t('availability.rule.title', { index: index + 1 })}</h4>
                        <p className="text-sm text-primary-600">
                          {t('availability.rule.daysInWeek', { count: rule.byWeekday.length, timeFrom: rule.timeFrom, timeTo: rule.timeTo })}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveRule(rule.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Weekdays */}
                    <div>
                      <label className="block text-sm font-medium text-primary-700 mb-3">
                        {t('availability.rule.days')}
                      </label>
                      <div className="grid grid-cols-7 gap-1">
                        {renderWeekdayCheckbox(rule, 1, t('availability.rule.weekdaysShort.mon'))}
                        {renderWeekdayCheckbox(rule, 2, t('availability.rule.weekdaysShort.tue'))}
                        {renderWeekdayCheckbox(rule, 3, t('availability.rule.weekdaysShort.wed'))}
                        {renderWeekdayCheckbox(rule, 4, t('availability.rule.weekdaysShort.thu'))}
                        {renderWeekdayCheckbox(rule, 5, t('availability.rule.weekdaysShort.fri'))}
                        {renderWeekdayCheckbox(rule, 6, t('availability.rule.weekdaysShort.sat'))}
                        {renderWeekdayCheckbox(rule, 0, t('availability.rule.weekdaysShort.sun'))}
                      </div>
                    </div>
                    
                    {/* Time range */}
                    <div>
                      <label className="block text-sm font-medium text-primary-700 mb-3">
                        {t('availability.rule.timeRange')}
                      </label>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-primary-600 mb-1">{t('availability.rule.from')}</label>
                          <input
                            type="time"
                            value={rule.timeFrom}
                            onChange={(e) => handleUpdateRule(rule.id, 'timeFrom', e.target.value)}
                            className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-primary-600 mb-1">{t('availability.rule.to')}</label>
                          <input
                            type="time"
                            value={rule.timeTo}
                            onChange={(e) => handleUpdateRule(rule.id, 'timeTo', e.target.value)}
                            className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Location */}
                    <div>
                      <label className="block text-sm font-medium text-primary-700 mb-3">
                        {t('availability.rule.location')}
                      </label>
                      <select
                        value={rule.location?.id || ''}
                        onChange={(e) => {
                          const locationId = e.target.value;
                          const location = user?.locations?.find((loc: any) => loc.id === locationId);
                          handleUpdateRule(rule.id, 'location', location || null);
                        }}
                        className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                      >
                        <option value="">{t('availability.rule.selectLocation')}</option>
                        {user?.locations?.map((loc: any) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Add Rule Button */}
          <div className="flex justify-center">
            <button
              onClick={handleAddRule}
              className="inline-flex items-center px-6 py-3 text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg font-medium transition-colors"
            >
              <Plus className="h-5 w-5 mr-2" />
              {t('availability.addRule')}
            </button>
          </div>
          
          {/* Save Button */}
          {rules.length > 0 && (
            <div className="flex justify-end">
              <button
                onClick={handleSaveRules}
                disabled={isSaving}
                className="inline-flex items-center px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t('availability.rule.saving')}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {t('availability.rule.save')}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Exceptions List */}
          {exceptions.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
              <Calendar className="h-12 w-12 text-primary-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-primary-900 mb-2">
                {t('availability.emptyExceptions')}
              </h3>
              <p className="text-primary-600 mb-6">
                {t('availability.emptyExceptionsDescription')}
              </p>
              <button
                onClick={handleAddException}
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('availability.addException')}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {exceptions.map((exception, index) => (
                <div key={exception.id} className="bg-white rounded-lg shadow-sm border border-primary-100 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                        <Calendar className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-primary-900">{t('availability.exception.title', { index: index + 1 })}</h4>
                        <p className="text-sm text-primary-600">
                          {exception.dateFrom} - {exception.dateTo}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveException(exception.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Date range */}
                    <div>
                      <label className="block text-sm font-medium text-primary-700 mb-3">
                        {t('availability.exception.unavailablePeriod')}
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-primary-600 mb-1">{t('availability.exception.fromDate')}</label>
                          <input
                            type="date"
                            value={exception.dateFrom}
                            onChange={(e) => handleUpdateException(exception.id, 'dateFrom', e.target.value)}
                            className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-primary-600 mb-1">{t('availability.exception.toDate')}</label>
                          <input
                            type="date"
                            value={exception.dateTo}
                            onChange={(e) => handleUpdateException(exception.id, 'dateTo', e.target.value)}
                            className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Reason */}
                    <div>
                      <label className="block text-sm font-medium text-primary-700 mb-3">
                        {t('availability.exception.reason')}
                      </label>
                      <input
                        type="text"
                        value={exception.reason || ''}
                        onChange={(e) => handleUpdateException(exception.id, 'reason', e.target.value)}
                        className="w-full rounded-lg border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                        placeholder={t('availability.exception.reasonPlaceholder')}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Add Exception Button */}
          <div className="flex justify-center">
            <button
              onClick={handleAddException}
              className="inline-flex items-center px-6 py-3 text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg font-medium transition-colors"
            >
              <Plus className="h-5 w-5 mr-2" />
              {t('availability.addException')}
            </button>
          </div>
          
          {/* Save Button */}
          {exceptions.length > 0 && (
            <div className="flex justify-end">
              <button
                onClick={handleSaveExceptions}
                disabled={isSaving}
                className="inline-flex items-center px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t('availability.exception.saving')}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {t('availability.exception.save')}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Preview calendar would go here */}
      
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
