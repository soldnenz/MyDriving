'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import NotificationBell from './NotificationBell';
import ProfileDropdown from './ProfileDropdown';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../_lib/context';

interface HeaderBarProps {
  onMenuClick?: () => void;
}

export default function HeaderBar({}: HeaderBarProps) {
  const { t } = useTranslation('instructor');
  const { t: tMain } = useTranslation();
  const { user } = useApp();
  const location = useLocation();
  const [compact, setCompact] = useState(false);
  const [title, setTitle] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  // Update title based on current path
  useEffect(() => {
    const path = location.pathname.split('/').filter(Boolean);
    
    // Default title is "Today"
    let pageTitle = t('header.today');
    
    // Check the second segment of the path (after /instructor/)
    if (path.length > 1) {
      switch(path[1]) {
        case 'schedule':
          pageTitle = t('header.schedule');
          break;
        case 'requests':
          pageTitle = t('header.requests');
          break;
        case 'sessions':
          pageTitle = t('header.sessions');
          break;
        case 'availability':
          pageTitle = t('header.availability');
          break;
        case 'pricing':
          pageTitle = t('header.pricing');
          break;
        case 'profile':
          pageTitle = t('header.profile');
          break;
      }
    }
    
    setTitle(pageTitle);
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
    if (!user || !user.name) return 'ИН';
    
    const nameParts = user.name.split(' ');
    if (nameParts.length >= 2) {
      return `${nameParts[0].charAt(0)}${nameParts[1].charAt(0)}`.toUpperCase();
    }
    return nameParts[0].charAt(0).toUpperCase();
  };

  return (
    <header 
      className={`header ${compact ? 'is-compact' : ''}`}
    >
      <div className="max-w-screen-lg mx-auto px-4 h-full flex items-center justify-between">
        {/* Logo */}
        <Link to="/instructor" className="flex items-center hover:opacity-80 transition-opacity">
          <div className="bg-gradient-primary p-2.5 rounded-lg mr-3 flex-shrink-0 shadow-sm">
            <Calendar className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-lg font-bold text-primary-900 hidden md:block">
            {tMain('app.title')}
          </h1>
        </Link>

        {/* Page Title - Center */}
        <h2 className="text-xl font-semibold text-primary-900 flex-1 text-center md:text-left md:ml-6">
          {title || t('header.today')}
        </h2>

        {/* Right Actions */}
        <div className="flex items-center space-x-3">
          <NotificationBell />
          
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
