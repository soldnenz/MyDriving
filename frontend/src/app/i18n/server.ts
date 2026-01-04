import { createI18nServer } from 'next-i18n-router/server';
import { locales, defaultLocale } from './settings';

export const { getRequestConfig } = createI18nServer({
  locales,
  defaultLocale,
  basePath: '/app',
  cookieName: 'my-driving-locale',
});
