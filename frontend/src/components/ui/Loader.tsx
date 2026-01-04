/**
 * Loader Component
 * Красивый компонент анимации загрузки
 */

import React from 'react';
import { useTranslation } from 'react-i18next';

export interface LoaderProps {
  /** Размер загрузчика: 'sm' | 'md' | 'lg' */
  size?: 'sm' | 'md' | 'lg';
  /** Показывать ли текст загрузки */
  showText?: boolean;
  /** Кастомный текст загрузки */
  text?: string;
  /** Полноэкранный режим */
  fullScreen?: boolean;
  /** Инлайн режим (для кнопок и т.д.) */
  inline?: boolean;
  /** Цвет загрузчика */
  color?: 'primary' | 'white' | 'gray';
  /** Дополнительные классы */
  className?: string;
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

const textSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const colorClasses = {
  primary: 'text-primary-600',
  white: 'text-white',
  gray: 'text-gray-600',
};

export const Loader: React.FC<LoaderProps> = ({
  size = 'md',
  showText = false,
  text,
  fullScreen = false,
  inline = false,
  color = 'primary',
  className = '',
}) => {
  const { t } = useTranslation();
  const displayText = text || t('common.loading');

  const spinner = (
    <div className={`${sizeClasses[size]} ${colorClasses[color]} ${className}`}>
      <svg
        className="animate-spin"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    </div>
  );

  if (inline) {
    return (
      <span className="inline-flex items-center gap-2">
        {spinner}
        {showText && (
          <span className={`${textSizeClasses[size]} ${colorClasses[color]}`}>
            {displayText}
          </span>
        )}
      </span>
    );
  }

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-4">
          {spinner}
          {showText && (
            <p className={`${textSizeClasses[size]} ${colorClasses[color]} font-medium`}>
              {displayText}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      {spinner}
      {showText && (
        <p className={`${textSizeClasses[size]} ${colorClasses[color]} font-medium`}>
          {displayText}
        </p>
      )}
    </div>
  );
};

/**
 * Компактный загрузчик для кнопок
 */
export const ButtonLoader: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => {
  return (
    <Loader
      size={size}
      inline
      color="white"
      className="mr-2"
    />
  );
};

/**
 * Загрузчик для центрированного контента
 */
export const CenteredLoader: React.FC<{ showText?: boolean; text?: string }> = ({
  showText = true,
  text,
}) => {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <Loader size="lg" showText={showText} text={text} />
    </div>
  );
};

/**
 * Загрузчик для списков/таблиц
 */
export const ListLoader: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <div className="space-y-3">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-lg shadow-sm p-4 animate-pulse"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-100 rounded-full"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-primary-100 rounded w-3/4"></div>
              <div className="h-3 bg-primary-50 rounded w-1/2"></div>
            </div>
            <div className="h-8 bg-primary-100 rounded w-24"></div>
          </div>
        </div>
      ))}
    </div>
  );
};

