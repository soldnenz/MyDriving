'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Settings, Menu, Users } from 'lucide-react';
import ProfileDropdown from './ProfileDropdown';
import { useTranslation } from 'react-i18next';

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

interface HeaderBarProps {
  onMenuClick?: () => void;
}

export default function HeaderBar({ onMenuClick }: HeaderBarProps) {
  const { t } = useTranslation('systemAdmin');
  const { t: tMain } = useTranslation();
  const location = useLocation();
  const [compact, setCompact] = useState(false);
  const [title, setTitle] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);
  const userRole = getUserRole();
  const isTechAdmin = userRole === 'tech_admin';
  
  // Отладка: логируем роль пользователя
  useEffect(() => {
    console.log('[HeaderBar] User role:', userRole, 'isTechAdmin:', isTechAdmin);
    console.log('[HeaderBar] localStorage user:', localStorage.getItem('user'));
  }, [userRole, isTechAdmin]);

  // Update title based on current path
  useEffect(() => {
    // Fallback для переводов, если namespace не загружен
    const safeT = (key: string, fallback?: string) => {
      try {
        const translation = t(key);
        return translation !== key ? translation : (fallback || key);
      } catch (e) {
        return fallback || key;
      }
    };
    
    const path = location.pathname.split('/').filter(Boolean);
    
    try {
      let pageTitle = safeT('header.dashboard', 'Панель управления');
      
      if (path.length > 1) {
        switch(path[1]) {
          case 'schools':
            pageTitle = safeT('header.schools', 'Автошколы');
            break;
          case 'cities':
            pageTitle = safeT('header.cities', 'Города');
            break;
        case 'locations':
          pageTitle = safeT('header.locations', 'Автодромы');
          break;
        case 'admins':
          pageTitle = safeT('header.admins', 'Системные админы');
          break;
        case 'profile':
            pageTitle = safeT('header.profile', 'Профиль');
            break;
        }
      }
      
      setTitle(pageTitle);
    } catch (e) {
      console.error('Error setting title:', e);
      setTitle('Панель управления');
    }
  }, [location.pathname, t]);

  // Handle scroll to make header compact
  useEffect(() => {
    const handleScroll = () => {
      setCompact(window.scrollY > 16);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Get user initials for the avatar
  const getUserInitials = () => {
    // TODO: Get from context
    return 'СА';
  };

  return (
    <header 
      className={`header ${compact ? 'is-compact' : ''}`}
    >
      <div className="max-w-screen-xl mx-auto px-4 h-full flex items-center justify-between">
        {/* Mobile menu button */}
        <button
          onClick={() => onMenuClick?.()}
          className="md:hidden p-2 hover:bg-primary-50 rounded-lg transition-colors mr-2"
        >
          <Menu className="h-5 w-5 text-primary-600" />
        </button>
        
        {/* Logo */}
        <Link to="/system-admin" className="flex items-center hover:opacity-80 transition-opacity">
          <div className="bg-gradient-primary p-2.5 rounded-lg mr-3 flex-shrink-0 shadow-sm">
            <Settings className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-lg font-bold text-primary-900 hidden md:block">
            {tMain('app.title')}
          </h1>
        </Link>

        {/* Page Title - Center */}
        <h2 className="text-xl font-semibold text-primary-900 flex-1 text-center md:text-left md:ml-6">
          {title || 'Панель управления'}
        </h2>

        {/* Right Actions */}
        <div className="flex items-center space-x-3">
          {/* System Admins link - только для tech_admin */}
          {isTechAdmin && (
            <Link 
              to="/system-admin/admins" 
              className="p-2 hover:bg-primary-50 rounded-lg transition-colors"
              title={t('header.admins')}
            >
              <Users className="h-5 w-5 text-primary-600" />
            </Link>
          )}
          
          {/* User Avatar */}
          <div 
            ref={avatarRef}
            className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center shadow-sm cursor-pointer relative"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
          >
            <span className="text-white text-sm font-medium">{getUserInitials()}</span>
            
            {/* Profile Dropdown */}
            <ProfileDropdown 
              isOpen={isProfileOpen} 
              onClose={() => setIsProfileOpen(false)} 
              avatarRef={avatarRef}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

