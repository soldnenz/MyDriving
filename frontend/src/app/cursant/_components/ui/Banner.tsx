'use client';

import React from 'react';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

type BannerType = 'error' | 'success' | 'info' | 'warning';

interface BannerProps {
  type: BannerType;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  onClose?: () => void;
  sticky?: boolean;
}

export default function Banner({
  type,
  title,
  description,
  action,
  onClose,
  sticky = false,
}: BannerProps) {
  // Colors and icons based on type
  const config = {
    error: {
      bgColor: 'bg-red-50',
      borderColor: 'border-red-300',
      textColor: 'text-red-800',
      icon: <AlertCircle className="h-5 w-5 text-red-600" />,
    },
    success: {
      bgColor: 'bg-green-50',
      borderColor: 'border-green-300',
      textColor: 'text-green-800',
      icon: <CheckCircle className="h-5 w-5 text-green-600" />,
    },
    info: {
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-300',
      textColor: 'text-blue-800',
      icon: <Info className="h-5 w-5 text-blue-600" />,
    },
    warning: {
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-300',
      textColor: 'text-yellow-800',
      icon: <AlertCircle className="h-5 w-5 text-yellow-600" />,
    },
  };

  const { bgColor, borderColor, textColor, icon } = config[type];

  return (
    <div
      className={`p-4 rounded-lg border ${bgColor} ${borderColor} ${
        sticky ? 'sticky top-20 z-40 mb-4' : ''
      }`}
    >
      <div className="flex">
        <div className="flex-shrink-0">{icon}</div>
        <div className="ml-3 flex-1">
          <h3 className={`text-sm font-medium ${textColor}`}>{title}</h3>
          {description && (
            <div className={`mt-2 text-sm ${textColor} opacity-90`}>
              {description}
            </div>
          )}
          {action && (
            <div className="mt-3">
              <button
                type="button"
                onClick={action.onClick}
                className={`inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md ${textColor} bg-white bg-opacity-30 hover:bg-opacity-50 transition-colors`}
              >
                {action.label}
              </button>
            </div>
          )}
        </div>
        {onClose && (
          <div className="flex-shrink-0 ml-3">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex ${textColor} hover:opacity-80 transition-opacity`}
            >
              <span className="sr-only">Close</span>
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
