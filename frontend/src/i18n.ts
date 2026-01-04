import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translations
import ruTranslations from './i18n/locales/ru.json';
import kzTranslations from './i18n/locales/kz.json';
import instructorRuTranslations from './app/instructor/locales/ru.json';
import instructorKzTranslations from './app/instructor/locales/kz.json';
import systemAdminRuTranslations from './app/system-admin/locales/ru.json';
import systemAdminKzTranslations from './app/system-admin/locales/kz.json';

const resources = {
  ru: {
    translation: ruTranslations,
    instructor: instructorRuTranslations,
    systemAdmin: systemAdminRuTranslations,
  },
  kz: {
    translation: kzTranslations,
    instructor: instructorKzTranslations,
    systemAdmin: systemAdminKzTranslations,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ru',
    debug: true, // Enable debug mode
    defaultNS: 'translation',
    
    interpolation: {
      escapeValue: false,
    },
    
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

// Add logging for i18n events
i18n.on('languageChanged', (lng) => {
  console.log('[i18n] languageChanged event fired:', lng)
  console.log('[i18n] Current language:', i18n.language)
  console.log('[i18n] Available languages:', Object.keys(resources))
})

i18n.on('initialized', () => {
  console.log('[i18n] Initialized with language:', i18n.language)
  console.log('[i18n] Available resources:', Object.keys(resources))
})

console.log('[i18n] Module loaded, current language:', i18n.language)

export default i18n;
