'use client';

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Calendar, Clock, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/cursant' && location.pathname === '/cursant') {
      return true;
    }
    return path !== '/cursant' && location.pathname.startsWith(path);
  };
  
  const links = [
    {
      path: '/cursant',
      label: t('header.myPractice'),
      icon: Home,
    },
    {
      path: '/cursant/book',
      label: t('header.book'),
      icon: Calendar,
    },
    {
      path: '/cursant/history',
      label: t('header.history'),
      icon: Clock,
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
