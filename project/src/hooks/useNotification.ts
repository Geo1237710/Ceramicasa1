import { useState, useCallback } from 'react';

interface NotificationState {
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  isVisible: boolean;
}

export const useNotification = () => {
  const [notification, setNotification] = useState<NotificationState>({
    message: '',
    type: 'success',
    isVisible: false
  });

  const showNotification = useCallback((
    message: string, 
    type: 'success' | 'info' | 'warning' | 'error' = 'success'
  ) => {
    setNotification({
      message,
      type,
      isVisible: true
    });
  }, []);

  const hideNotification = useCallback(() => {
    setNotification(prev => ({
      ...prev,
      isVisible: false
    }));
  }, []);

  return {
    notification,
    showNotification,
    hideNotification
  };
};