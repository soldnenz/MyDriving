import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// Types
import { InstructorUser } from '../_types/user';

interface AppContextType {
  user: InstructorUser | null;
  isLoading: boolean;
  notifications: any[];
  unreadCount: number;
  markNotificationsAsRead: () => void;
  refreshUser: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [user, setUser] = useState<InstructorUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load initial user data
  React.useEffect(() => {
    const loadUserData = async () => {
      try {
        // Симулируем загрузку данных
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Тестовые данные
        setUser({
          id: 'inst-123',
          name: 'Иван Петров',
          role: 'instructor',
          avatar: null,
          phone: '+7 (701) 555-1234',
          email: 'instructor@example.com',
          schools: [{ id: 'school-1', name: 'АвтоШкола №1' }],
          locations: [
            { id: 'loc-1', name: 'ТРЦ Мега', address: 'пр. Абая, 44' },
            { id: 'loc-2', name: 'ТЦ Достык', address: 'ул. Сатпаева, 12' }
          ],
          vehicles: [
            { id: 'car-1', make: 'Toyota', model: 'Corolla', year: 2020, plate: 'A123BC', gearbox: 'AT' }
          ]
        });
        
        // Тестовые уведомления
        const mockNotifications = [
          { 
            id: 'notif-1', 
            type: 'bookingRequest', 
            title: t('instructor:notifications.newRequest'),
            message: 'Новая заявка от Айман С. на 25.10.2025',
            createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 минут назад
            isRead: false,
            meta: { requestId: 'req-123' }
          },
          { 
            id: 'notif-2', 
            type: 'bookingConfirmed', 
            title: t('instructor:notifications.bookingConfirmed'),
            message: 'Подтверждена запись с Маратом К. на 22.10.2025',
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 часа назад
            isRead: true,
            meta: { bookingId: 'book-456' }
          }
        ];
        
        setNotifications(mockNotifications);
        setUnreadCount(mockNotifications.filter(n => !n.isRead).length);
      } catch (error) {
        console.error('Failed to load user data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [t]);

  // Mark all notifications as read
  const markNotificationsAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  // Refresh user data
  const refreshUser = async () => {
    setIsLoading(true);
    try {
      // В реальном приложении здесь будет запрос к API
      await new Promise(resolve => setTimeout(resolve, 300));
      // Обновленные данные пользователя
      // setUser(updatedUser);
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    user,
    isLoading,
    notifications,
    unreadCount,
    markNotificationsAsRead,
    refreshUser
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
