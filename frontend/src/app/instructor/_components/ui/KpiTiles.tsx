import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Check, Calendar, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface KpiTileProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  link?: string;
  linkText?: string;
}

const KpiTile: React.FC<KpiTileProps> = ({ 
  title, value, icon, color, link, linkText 
}) => (
  <div className={`kpi-tile p-4 relative overflow-hidden ${link ? 'cursor-pointer' : ''}`}>
    <div className="flex items-start justify-between">
      <div>
        <h4 className="text-sm text-gray-500 font-medium mb-1">{title}</h4>
        <p className="text-2xl font-bold text-primary-900">{value}</p>
        {link && linkText && (
          <Link to={link} className="text-xs text-primary-600 hover:text-primary-800 mt-2 block">
            {linkText}
          </Link>
        )}
      </div>
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
        {icon}
      </div>
    </div>
    <div className={`absolute -bottom-6 -right-6 w-24 h-24 rounded-full opacity-10 ${color}`} />
  </div>
);

interface KpiTilesProps {
  data: {
    pendingRequests: number;
    todayConfirmed: number;
    freeWindows: number;
    cancelledToday: number;
  };
  isLoading?: boolean;
}

export default function KpiTiles({ data, isLoading = false }: KpiTilesProps) {
  const { t } = useTranslation('instructor');
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="kpi-tile p-4 animate-pulse">
            <div className="h-4 bg-primary-100 rounded-full w-3/4 mb-3"></div>
            <div className="h-8 bg-primary-100 rounded-full w-1/3"></div>
          </div>
        ))}
      </div>
    );
  }
  
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiTile
        title={t('today.pendingRequests')}
        value={data.pendingRequests}
        icon={<Clock className="h-5 w-5 text-white" />}
        color="bg-amber-500"
        link="/instructor/requests"
        linkText={t('nav.requests')}
      />
      
      <KpiTile
        title={t('today.todayBookings')}
        value={data.todayConfirmed}
        icon={<Check className="h-5 w-5 text-white" />}
        color="bg-emerald-500"
      />
      
      <KpiTile
        title={t('today.freeSlots')}
        value={data.freeWindows}
        icon={<Calendar className="h-5 w-5 text-white" />}
        color="bg-blue-500"
      />
      
      <KpiTile
        title={t('today.cancelledToday')}
        value={data.cancelledToday}
        icon={<AlertTriangle className="h-5 w-5 text-white" />}
        color="bg-red-500"
      />
    </div>
  );
}
