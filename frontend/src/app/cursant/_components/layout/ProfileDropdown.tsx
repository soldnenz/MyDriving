'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Settings, LogOut, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { logout } from '../../../../lib/api/auth';
import { useAlert } from '../../../../contexts/AlertContext';
import { useApp } from '../../_lib/context';

interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  avatarRef: React.RefObject<HTMLDivElement>;
}

export default function ProfileDropdown({ isOpen, onClose, avatarRef }: ProfileDropdownProps) {
  const { t, i18n } = useTranslation();
  const { user } = useApp();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { showError, showSuccess } = useAlert();
  const [showLanguages, setShowLanguages] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  
  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user) return '?';
    const first = user.firstName?.[0]?.toUpperCase() || '';
    const last = user.lastName?.[0]?.toUpperCase() || '';
    return `${first}${last}` || '?';
  };
  
  // Get user full name
  const getUserName = () => {
    if (!user) return '';
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || '';
  };
  
  // Get user phone
  const getUserPhone = () => {
    return user?.phone || '';
  };
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen) {
        const target = event.target as Node;
        
        // Если клик внутри dropdown - ничего не делаем
        if (dropdownRef.current && dropdownRef.current.contains(target)) {
          return;
        }
        
        // Если клик на аватаре - ничего не делаем (обрабатывается в HeaderBar)
        if (avatarRef.current && avatarRef.current.contains(target)) {
          return;
        }
        
        // Клик вне dropdown и вне аватара - закрываем
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose, avatarRef]);
  
  // Handle language change
  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    setShowLanguages(false);
  };
  
  // Handle logout
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      showSuccess(t('auth.logout.success') || 'Выход выполнен успешно');
      onClose();
      // Перенаправляем на страницу входа
      setTimeout(() => {
        navigate('/auth');
      }, 500);
    } catch (error) {
      // Даже если запрос не удался, перенаправляем на страницу входа
      // Токен уже очищен в функции logout
      showError(t('auth.logout.error') || 'Ошибка при выходе из системы');
      onClose();
      setTimeout(() => {
        navigate('/auth');
      }, 500);
    } finally {
      setIsLoggingOut(false);
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <div 
      ref={dropdownRef}
      className="absolute top-full right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-primary-100 overflow-hidden z-50"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="p-4 border-b border-primary-100">
        <div className="flex items-center">
          {user?.avatar ? (
            <img 
              src={user.avatar} 
              alt={getUserName()} 
              className="w-10 h-10 rounded-full object-cover shadow-sm"
            />
          ) : (
            <div className="w-10 h-10 bg-gradient-primary rounded-full flex items-center justify-center shadow-sm">
              <span className="text-white font-medium text-sm">{getUserInitials()}</span>
            </div>
          )}
          <div className="ml-3 flex-1 min-w-0">
            <p className="font-medium text-primary-900 truncate">{getUserName() || t('header.profile')}</p>
            <p className="text-sm text-primary-500 truncate">{getUserPhone() || ''}</p>
          </div>
        </div>
      </div>
      
      <div className="py-1">
        <Link
          to="/cursant/profile"
          className="flex items-center px-4 py-2 text-sm text-primary-700 hover:bg-primary-50"
          onClick={onClose}
        >
          <User className="h-4 w-4 mr-3 text-primary-500" strokeWidth={2} />
          {t('header.profile')}
        </Link>
        
        <button
          className="w-full flex items-center px-4 py-2 text-sm text-primary-700 hover:bg-primary-50"
          onClick={() => setShowLanguages(!showLanguages)}
        >
          <Globe className="h-4 w-4 mr-3 text-primary-500" strokeWidth={2} />
          {t('header.language')}
          <svg className="ml-auto h-4 w-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showLanguages ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
          </svg>
        </button>
        
        {showLanguages && (
          <div className="bg-primary-50 px-4 py-2">
            <button 
              className={`block w-full text-left px-3 py-1 rounded-md text-sm ${i18n.language === 'ru' ? 'bg-primary-100 text-primary-800 font-medium' : 'text-primary-600 hover:bg-primary-100'}`}
              onClick={() => changeLanguage('ru')}
            >
              Русский
            </button>
            <button 
              className={`block w-full text-left px-3 py-1 rounded-md text-sm ${i18n.language === 'kz' ? 'bg-primary-100 text-primary-800 font-medium' : 'text-primary-600 hover:bg-primary-100'}`}
              onClick={() => changeLanguage('kz')}
            >
              Қазақша
            </button>
          </div>
        )}
      </div>
      
      <div className="border-t border-primary-100">
        <button
          className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut className="h-4 w-4 mr-3" strokeWidth={2} />
          {isLoggingOut ? (t('auth.logout.processing') || 'Выход...') : t('profile.logoutButton')}
        </button>
      </div>
    </div>
  );
}
