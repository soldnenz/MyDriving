import React from 'react';
import { useTranslation } from 'react-i18next';

export default function SystemAdminProfilePage() {
  const { t } = useTranslation('systemAdmin');

  return (
    <div>
      <h1 className="text-2xl font-bold text-primary-900 mb-6">
        {t('header.profile')}
      </h1>
      <div className="bg-white rounded-lg shadow-sm border border-primary-100 p-6">
        <p className="text-primary-600">Страница профиля в разработке</p>
      </div>
    </div>
  );
}

