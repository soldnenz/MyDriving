import { createI18nClient } from 'next-i18n-router/client';
import type { Locale } from '../../../i18n/settings';

export type TranslationKey = string;

// Client-side i18n configuration for instructor
export const instructorI18nClient = createI18nClient(async (locale: Locale) => {
  switch (locale) {
    case 'ru':
      return import('./locales/ru.json').then((module) => module.default);
    case 'kz':
      return import('./locales/kz.json').then((module) => module.default);
    default:
      return import('./locales/ru.json').then((module) => module.default);
  }
});

// Type-safe translation function for instructor
export function getInstructorTranslations(locale: Locale) {
  switch (locale) {
    case 'ru':
      return import('./locales/ru.json').then((module) => module.default);
    case 'kz':
      return import('./locales/kz.json').then((module) => module.default);
    default:
      return import('./locales/ru.json').then((module) => module.default);
  }
}

export function useInstructorTranslation() {
  // This would be integrated with your i18n solution
  // For now we'll return a simple t function
  const t = (key: TranslationKey, params?: Record<string, string | number>) => {
    // Split the key by dots to access nested properties
    const keys = key.split('.');
    
    // Get current locale
    // In a real implementation, this would come from your i18n context
    const locale = 'ru'; // Default to Russian
    
    // In a real implementation, this would be your translation object
    // For now, this is just a placeholder
    let translation: any = {};
    
    // Traverse the translation object based on the key path
    let value = keys.reduce((obj, k) => obj?.[k] ?? key, translation);
    
    // Replace parameters if any
    if (params && typeof value === 'string') {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        value = value.replace(new RegExp(`{${paramKey}}`, 'g'), String(paramValue));
      });
    }
    
    return value as string;
  };
  
  return { t };
}
