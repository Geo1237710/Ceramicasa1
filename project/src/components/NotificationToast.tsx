import React, { useState, useEffect } from 'react';
import { CheckCircle, Plus, X } from 'lucide-react';

interface NotificationToastProps {
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  isVisible: boolean;
  onClose: () => void;
  autoClose?: boolean;
  duration?: number;
}

const NotificationToast: React.FC<NotificationToastProps> = ({
  message,
  type = 'success',
  isVisible,
  onClose,
  autoClose = true,
  duration = 3000
}) => {
  useEffect(() => {
    if (isVisible && autoClose) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, autoClose, duration, onClose]);

  if (!isVisible) return null;

  const typeStyles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    error: 'bg-red-50 border-red-200 text-red-800'
  };

  const iconMap = {
    success: CheckCircle,
    info: Plus,
    warning: Plus,
    error: X
  };

  const Icon = iconMap[type];

  return (
    <div className={`fixed top-4 right-4 z-50 max-w-sm w-full transform transition-all duration-400 ${
      isVisible ? 'translate-x-0 opacity-100 toast-enter' : 'translate-x-full opacity-0 toast-exit'
    }`}>
      <div className={`rounded-xl border shadow-premium-lg p-4 ${typeStyles[type]}`}>
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">
              {message}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0">
            <button
              onClick={onClose}
              className="inline-flex text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationToast;