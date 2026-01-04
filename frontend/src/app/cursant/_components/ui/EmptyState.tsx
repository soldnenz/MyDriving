'use client';

import React from 'react';
import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  actionUrl?: string;
  icon?: React.ReactNode;
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  actionUrl,
  icon,
}: EmptyStateProps) {
  const { t } = useTranslation();
  
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white rounded-xl border border-primary-100 text-center">
      <div className="bg-primary-50 p-4 rounded-full mb-4">
        {icon || <Calendar className="h-8 w-8 text-primary-400" />}
      </div>
      
      <h3 className="text-xl font-semibold text-primary-900 mb-2">
        {title || t('home.emptyState')}
      </h3>
      
      {description && (
        <p className="text-primary-600 mb-6">{description}</p>
      )}
      
      {actionLabel && actionUrl && (
        <Link
          to={actionUrl}
          className="px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
