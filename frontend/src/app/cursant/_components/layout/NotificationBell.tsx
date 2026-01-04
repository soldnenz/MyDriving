'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '../../_hooks/useNotifications';
import NotificationsDropdown from './NotificationsDropdown';
import { useTranslation } from 'react-i18next';

export default function NotificationBell() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { unreadCount, notifications, markAllAsRead } = useNotifications();
  const bellRef = useRef<HTMLDivElement>(null);
  
  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleClickOutside = () => {
    setIsOpen(false);
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClick);
    }
    
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  const handleReadAll = async () => {
    await markAllAsRead();
  };

  const formatUnreadCount = (count: number): string => {
    if (count === 0) return '';
    if (count > 9) return '9+';
    return count.toString();
  };

  return (
    <div className="relative" ref={bellRef}>
      <button 
        className="p-2 relative"
        onClick={toggleDropdown}
        aria-label={t('header.notifications')}
      >
        <Bell className="h-5 w-5 text-primary-700" />
        
        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
            {formatUnreadCount(unreadCount)}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <NotificationsDropdown 
          notifications={notifications} 
          onReadAll={handleReadAll}
          onClickOutside={handleClickOutside}
        />
      )}
    </div>
  );
}
