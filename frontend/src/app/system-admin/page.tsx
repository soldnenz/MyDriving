import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { School, Users, UserCheck, GraduationCap, MapPin, Building2 } from 'lucide-react';
import { getStatistics } from '../../lib/api/systemAdmin';
import { Loader2, AlertCircle } from 'lucide-react';

export default function SystemAdminDashboard() {
  const { t } = useTranslation('systemAdmin');
  const [stats, setStats] = useState({
    schools: 0,
    instructors: 0,
    managers: 0,
    students: 0,
    cities: 0,
    locations: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setIsLoading(true);
        setHasError(false);
        const response = await getStatistics();

        if (response.success) {
          setStats(response.data);
        } else {
          setHasError(true);
        }
      } catch (error: any) {
        console.error('Error loading stats:', error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, []);

  const statCards = [
    {
      icon: School,
      label: t('dashboard.stats.schools'),
      value: stats.schools,
      color: 'bg-blue-500',
    },
    {
      icon: Users,
      label: t('dashboard.stats.instructors'),
      value: stats.instructors,
      color: 'bg-green-500',
    },
    {
      icon: UserCheck,
      label: t('dashboard.stats.managers'),
      value: stats.managers,
      color: 'bg-purple-500',
    },
    {
      icon: GraduationCap,
      label: t('dashboard.stats.students'),
      value: stats.students,
      color: 'bg-orange-500',
    },
    {
      icon: MapPin,
      label: t('dashboard.stats.cities'),
      value: stats.cities,
      color: 'bg-indigo-500',
    },
    {
      icon: Building2,
      label: t('dashboard.stats.locations'),
      value: stats.locations,
      color: 'bg-pink-500',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-primary-900 mb-6">
        {t('dashboard.title')}
      </h1>

      {hasError && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 flex items-center" role="alert">
          <AlertCircle className="h-5 w-5 mr-3" />
          <div>
            <p className="font-bold">{t('common.error', 'Ошибка')}</p>
            <p>{t('dashboard.errorLoadingStats', 'Не удалось загрузить статистику. Попробуйте обновить страницу.')}</p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 text-primary-400 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-lg shadow-sm border border-primary-100 p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-primary-600 mb-1">{card.label}</p>
                    <p className="text-3xl font-bold text-primary-900">{card.value}</p>
                  </div>
                  <div className={`${card.color} p-3 rounded-lg`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

