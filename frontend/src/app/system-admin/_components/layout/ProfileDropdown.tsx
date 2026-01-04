'use client';

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, User, Globe } from 'lucide-react';
import { logout } from '../../../../lib/api/auth';

interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  avatarRef: React.RefObject<HTMLDivElement>;
}

export default function ProfileDropdown({ isOpen, onClose, avatarRef }: ProfileDropdownProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [showLanguages, setShowLanguages] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        avatarRef.current &&
        !avatarRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, avatarRef]);

  // Handle language change
  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    setShowLanguages(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/auth');
    } catch (error) {
      console.error('Logout error:', error);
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
      <div className="py-1">
        <button
          onClick={() => {
            navigate('/system-admin/profile');
            onClose();
          }}
          className="w-full flex items-center px-4 py-2 text-sm text-primary-700 hover:bg-primary-50 transition-colors"
        >
          <User className="h-4 w-4 mr-3 text-primary-500" strokeWidth={2} />
          <span>{t('header.profile', { ns: 'systemAdmin' })}</span>
        </button>
        
        <button
          className="w-full flex items-center px-4 py-2 text-sm text-primary-700 hover:bg-primary-50 transition-colors"
          onClick={() => setShowLanguages(!showLanguages)}
        >
          <Globe className="h-4 w-4 mr-3 text-primary-500" strokeWidth={2} />
          <span className="flex-1 text-left">{t('common.language', { ns: 'systemAdmin' })}</span>
          <svg className="h-4 w-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showLanguages ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
          </svg>
        </button>
        
        {showLanguages && (
          <div className="bg-primary-50 px-4 py-2">
            <button 
              className={`block w-full text-left px-3 py-1 rounded-md text-sm transition-colors ${
                i18n.language === 'ru' 
                  ? 'bg-primary-100 text-primary-800 font-medium' 
                  : 'text-primary-600 hover:bg-primary-100'
              }`}
              onClick={() => changeLanguage('ru')}
            >
              Русский
            </button>
            <button 
              className={`block w-full text-left px-3 py-1 rounded-md text-sm transition-colors ${
                i18n.language === 'kz' 
                  ? 'bg-primary-100 text-primary-800 font-medium' 
                  : 'text-primary-600 hover:bg-primary-100'
              }`}
              onClick={() => changeLanguage('kz')}
            >
              Қазақша
            </button>
          </div>
        )}
      </div>
      
      <div className="border-t border-primary-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4 mr-3" strokeWidth={2} />
          <span>{t('auth.logout.button')}</span>
        </button>
      </div>
    </div>
  );
}

