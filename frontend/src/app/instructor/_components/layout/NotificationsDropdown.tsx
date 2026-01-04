import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Clock } from 'lucide-react';
import { useApp } from '../../_lib/context';

interface NotificationsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  bellRef: React.RefObject<HTMLDivElement>;
}

export default function NotificationsDropdown({ isOpen, onClose, bellRef }: NotificationsDropdownProps) {
  const { t } = useTranslation();
  const { notifications, markNotificationsAsRead } = useApp();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        bellRef.current && 
        !bellRef.current.contains(event.target as Node) && 
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, bellRef, onClose]);

  // Handle mark all as read
  const handleMarkAllAsRead = () => {
    markNotificationsAsRead();
  };

  // Format time ago
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.round(diffMs / 60000);
    
    if (diffMins < 60) {
      return t('notifications.minutesAgo', { minutes: diffMins });
    } else if (diffMins < 1440) {
      const hours = Math.floor(diffMins / 60);
      return `${hours}ч назад`;
    } else {
      const days = Math.floor(diffMins / 1440);
      return `${days}д назад`;
    }
  };

  // Get icon by notification type
  const getNotificationIcon = (type: string) => {
    // In a real app, we'd have different icons for different notification types
    return <Bell className="h-4 w-4" />;
  };

  if (!isOpen) return null;

  return (
    <div 
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-xl shadow-lg border border-primary-100 z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-primary-100">
        <h4 className="font-medium text-primary-900">{t('header.notifications')}</h4>
        <button 
          className="text-sm text-primary-600 hover:text-primary-800"
          onClick={handleMarkAllAsRead}
        >
          {t('header.markAllAsRead')}
        </button>
      </div>

      {/* Notifications list */}
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-primary-500">
            Нет новых уведомлений
          </div>
        ) : (
          notifications.map(notification => (
            <div 
              key={notification.id}
              className={`p-3 border-b border-primary-50 hover:bg-primary-50 cursor-pointer ${
                !notification.isRead ? 'bg-primary-50' : ''
              }`}
            >
              <div className="flex items-start">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mr-2 ${
                  !notification.isRead ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${!notification.isRead ? 'text-primary-900' : 'text-gray-700'}`}>
                    {notification.title}
                  </p>
                  <p className="text-xs text-primary-600 line-clamp-2 mt-0.5">
                    {notification.message}
                  </p>
                  <div className="flex items-center mt-1">
                    <Clock className="h-3 w-3 text-primary-400" />
                    <span className="text-xs text-primary-400 ml-1">
                      {formatTimeAgo(notification.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-2 text-center border-t border-primary-100">
        <button className="text-sm text-primary-600 hover:text-primary-800 p-1">
          {t('header.allNotifications')}
        </button>
      </div>
    </div>
  );
}
