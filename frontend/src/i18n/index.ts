import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import ru from './locales/ru.json';
import kz from './locales/kz.json';

const resources = {
  ru: {
    translation: ru
  },
  kz: {
    translation: kz
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ru',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

// Экспортируем типизированную функцию для получения переводов
export function useTranslation() {
  const { t, i18n } = require('react-i18next').useTranslation();
  return { t, i18n };
}

export default i18n;
