import { useState, useEffect } from 'react';
import { 
  getNotifications, 
  markNotificationsAsRead, 
  getUnreadNotificationsCount,
  Notification 
} from '../../../lib/api/student';
import { useErrorHandler } from '../../../lib/api/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const { handleError } = useErrorHandler();
  const { showError } = useAlert();

  // Fetch notifications
  const fetchNotifications = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [notificationsResponse, countResponse] = await Promise.all([
        getNotifications(),
        getUnreadNotificationsCount(),
      ]);
      
      if (notificationsResponse.success && notificationsResponse.data) {
        setNotifications(notificationsResponse.data);
      } else if (!notificationsResponse.success) {
        const errorMessage = handleError(notificationsResponse as any);
        showError(errorMessage);
        setError(new Error(errorMessage));
      }
      
      if (countResponse.success && countResponse.data) {
        setUnreadCount(countResponse.data.count);
      }
    } catch (err) {
      const errorMessage = handleError(err);
      showError(errorMessage);
      setError(err instanceof Error ? err : new Error(errorMessage));
    } finally {
      setIsLoading(false);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await markNotificationsAsRead();
      if (response.success) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
      } else {
        const errorMessage = handleError(response as any);
        showError(errorMessage);
      }
    } catch (err) {
      const errorMessage = handleError(err);
      showError(errorMessage);
      setError(err instanceof Error ? err : new Error(errorMessage));
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchNotifications();
    
    // Polling for new notifications every 30 seconds
    const intervalId = setInterval(fetchNotifications, 30000);
    
    return () => clearInterval(intervalId);
  }, []);

  return { 
    notifications, 
    unreadCount, 
    isLoading, 
    error, 
    fetchNotifications, 
    markAllAsRead 
  };
}
