import { useState, useRef } from 'react';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../_lib/context';
import NotificationsDropdown from './NotificationsDropdown';

export default function NotificationBell() {
  const { t } = useTranslation();
  const { unreadCount } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative" ref={bellRef}>
      <div 
        className="w-8 h-8 rounded-full hover:bg-primary-100 flex items-center justify-center cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={t('header.notifications')}
      >
        <Bell className="h-5 w-5 text-primary-800" />
        
        {unreadCount > 0 && (
          <div className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
            <span className="text-[10px] font-medium text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </div>
        )}
      </div>
      
      <NotificationsDropdown 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
        bellRef={bellRef}
      />
    </div>
  );
}
