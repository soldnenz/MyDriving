'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Loader } from '../../../../components/ui/Loader';

interface CancelDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export default function CancelDialog({
  isOpen,
  onClose,
  onConfirm,
  disabled = false,
  isLoading = false
}: CancelDialogProps) {
  const { t } = useTranslation();
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-lg">
        <div className="flex items-start">
          <div className="flex-shrink-0 text-red-500">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="ml-3">
            <h3 className="text-lg font-medium text-primary-900">
              Отменить бронирование
            </h3>
            <div className="mt-2">
              <p className="text-sm text-primary-600">
                Вы уверены, что хотите отменить это бронирование? Это действие нельзя отменить.
              </p>
              {disabled && (
                <p className="mt-2 text-sm text-red-600">
                  {t('errors.cancelBlocked')}
                </p>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-primary-300 rounded-md text-primary-700 hover:bg-primary-50 transition-colors"
          >
            Нет, оставить
          </button>
          <button
            onClick={onConfirm}
            disabled={disabled || isLoading}
            className={`px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center ${
              (disabled || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {isLoading && <Loader size="sm" inline color="white" className="mr-2" />}
            Да, отменить
          </button>
        </div>
      </div>
    </div>
  );
}
