'use client';

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  LayoutDashboard,
  School,
  MapPin,
  Building2,
  Users,
  Menu,
  X
} from 'lucide-react';

interface SidebarProps {
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

// Helper function to get user role from localStorage
const getUserRole = (): string | null => {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      const role = user.role || null;
      // Нормализуем роль: TechAdmin -> tech_admin, SystemAdmin -> system_admin и т.д.
      if (role && typeof role === 'string') {
        // Если уже в snake_case, возвращаем как есть
        if (role.includes('_')) {
          return role.toLowerCase();
        }
        // Конвертируем PascalCase в snake_case: TechAdmin -> tech_admin
        return role
          .replace(/([a-z])([A-Z])/g, '$1_$2')
          .toLowerCase();
      }
      return role;
    }
  } catch (e) {
    console.error('Error parsing user from localStorage:', e);
  }
  return null;
};

export default function Sidebar({ isMobileOpen, onMobileClose }: SidebarProps) {
  const { t } = useTranslation('systemAdmin');
  const location = useLocation();
  const userRole = getUserRole();
  const isTechAdmin = userRole === 'tech_admin';
  
  // Отладка: логируем роль пользователя
  React.useEffect(() => {
    console.log('[Sidebar] User role:', userRole, 'isTechAdmin:', isTechAdmin);
  }, [userRole, isTechAdmin]);
  
  const isActive = (path: string) => {
    if (path === '/system-admin' && location.pathname === '/system-admin') {
      return true;
    }
    return path !== '/system-admin' && location.pathname.startsWith(path);
  };
  
  const links = [
    {
      path: '/system-admin',
      label: t('header.dashboard'),
      icon: LayoutDashboard,
    },
    {
      path: '/system-admin/schools',
      label: t('header.schools'),
      icon: School,
    },
    {
      path: '/system-admin/cities',
      label: t('header.cities'),
      icon: MapPin,
    },
    {
      path: '/system-admin/locations',
      label: t('header.locations'),
      icon: Building2,
    },
    // Добавляем ссылку на системных админов только для tech_admin
    ...(isTechAdmin ? [{
      path: '/system-admin/admins',
      label: t('admins.title', 'Системные админы'),
      icon: Users,
    }] : []),
  ];
  
  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onMobileClose}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`sidebar ${isMobileOpen ? 'open' : ''}`}>
        <div className="h-full flex flex-col">
          {/* Mobile header */}
          <div className="md:hidden flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold text-primary-900">
              {t('header.dashboard')}
            </h2>
            <button
              onClick={onMobileClose}
              className="p-2 hover:bg-primary-50 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-primary-600" />
            </button>
          </div>
          
          {/* Navigation links */}
          <nav className="flex-1 p-4 space-y-2">
            {links.map(({ path, label, icon: Icon }) => {
              const active = isActive(path);
              return (
                <Link
                  key={path}
                  to={path}
                  onClick={onMobileClose}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    active
                      ? 'bg-primary-100 text-primary-900 font-medium'
                      : 'text-primary-600 hover:bg-primary-50 hover:text-primary-900'
                  }`}
                >
                  <Icon 
                    className={`h-5 w-5 ${active ? 'text-primary-600' : 'text-primary-400'}`} 
                    strokeWidth={active ? 2.5 : 2} 
                  />
                  <span className="text-sm">{label}</span>
                </Link>
              );
            })}
            {/* Временная отладка - показываем роль пользователя */}
            {process.env.NODE_ENV === 'development' && (
              <div className="px-4 py-2 text-xs text-gray-500 border-t mt-4">
                Role: {userRole || 'не определен'}
                <br />
                Tech Admin: {isTechAdmin ? 'Да' : 'Нет'}
              </div>
            )}
          </nav>
        </div>
      </aside>
    </>
  );
}

