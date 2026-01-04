'use client';

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  Calendar, 
  Clock, 
  List, 
  FileEdit,
  CalendarRange,
  UserCircle 
} from 'lucide-react';

export default function BottomNav() {
  const { t } = useTranslation('instructor');
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/instructor' && location.pathname === '/instructor') {
      return true;
    }
    return path !== '/instructor' && location.pathname.startsWith(path);
  };
  
  const links = [
    {
      path: '/instructor',
      label: t('nav.today'),
      icon: Clock,
    },
    {
      path: '/instructor/schedule',
      label: t('nav.schedule'),
      icon: Calendar,
    },
    {
      path: '/instructor/requests',
      label: t('nav.requests'),
      icon: List,
    },
    {
      path: '/instructor/sessions',
      label: t('nav.sessions'),
      icon: FileEdit,
    },
    {
      path: '/instructor/availability',
      label: t('nav.availability'),
      icon: CalendarRange,
    },
    {
      path: '/instructor/profile',
      label: t('nav.profile'),
      icon: UserCircle,
    },
  ];
  
  return (
    <nav className="bottom-nav">
      <div className="flex h-full">
        {links.map(({ path, label, icon: Icon }) => {
          const active = isActive(path);
          return (
            <Link
              key={path}
              to={path}
              className={`flex flex-col items-center justify-center flex-1 ${
                active ? 'text-primary-600' : 'text-primary-400'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-primary-600' : 'text-primary-400'}`} strokeWidth={active ? 2.5 : 2} />
              <span className="text-xs mt-1">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
