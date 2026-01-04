'use client';

import React, { useRef, useEffect } from 'react';
import { CheckCircle, AlertTriangle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface Notification {
  id: string;
  type: 'booking_confirmed' | 'booking_cancelled' | 'booking_requested' | 'other';
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  bookingId?: string;
}

interface NotificationsDropdownProps {
  notifications: Notification[];
  onReadAll: () => void;
  onClickOutside: () => void;
}

export default function NotificationsDropdown({ 
  notifications, 
  onReadAll, 
  onClickOutside 
}: NotificationsDropdownProps) {
  const { t } = useTranslation();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Format minutes ago
  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    return t('notifications.minutesAgo', { minutes: diffMins });
  };

  // Get icon based on notification type
  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'booking_confirmed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'booking_cancelled':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'booking_requested':
      default:
        return <Clock className="h-5 w-5 text-blue-500" />;
    }
  };

  // Get title based on notification type
  const getNotificationTitle = (type: Notification['type']) => {
    switch (type) {
      case 'booking_confirmed':
        return t('notifications.bookingConfirmed');
      case 'booking_cancelled':
        return t('notifications.bookingCancelled');
      case 'booking_requested':
        return t('notifications.bookingRequested');
      default:
        return '';
    }
  };

  return (
    <div 
      ref={dropdownRef}
      className="absolute right-0 mt-1 w-80 max-h-[60vh] overflow-y-auto bg-white rounded-lg shadow-lg z-50"
    >
      {/* Header */}
      <div className="p-4 border-b">
        <h3 className="text-lg font-semibold text-primary-900">
          {t('header.notifications')}
        </h3>
      </div>

      {/* Notification list */}
      <div className="divide-y">
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-primary-500">
            No notifications
          </div>
        ) : (
          notifications.map((notification) => (
            <Link 
              to={notification.bookingId ? `/cursant/history?id=${notification.bookingId}` : '#'} 
              key={notification.id} 
              className={`p-4 hover:bg-primary-50 flex items-start ${!notification.read ? 'bg-primary-50/50' : ''}`}
            >
              <div className="mr-3 mt-1">
                {getNotificationIcon(notification.type)}
              </div>
              <div className="flex-1">
                <p className="font-medium text-primary-900">
                  {getNotificationTitle(notification.type)}
                </p>
                <p className="text-sm text-primary-600">
                  {notification.description}
                </p>
                <p className="text-xs text-primary-400 mt-1">
                  {formatTimeAgo(notification.createdAt)}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t text-center">
        <button 
          onClick={onReadAll}
          className="text-sm text-accent-blue hover:underline mr-4"
        >
          {t('header.markAllAsRead')}
        </button>
        <Link 
          to="/cursant/notifications" 
          className="text-sm text-primary-700 hover:underline"
        >
          {t('header.allNotifications')}
        </Link>
      </div>
    </div>
  );
}
