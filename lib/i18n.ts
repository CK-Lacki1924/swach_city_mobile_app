import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';

// Spec B2: same namespaces in every language; hi/kn start empty and fall back to English.
// To translate, fill in locales/hi/*.json or locales/kn/*.json — no code changes needed.
const resources = {
  en: {
    common: require('../locales/en/common.json'),
    complaints: require('../locales/en/complaints.json'),
    auth: require('../locales/en/auth.json'),
    profile: require('../locales/en/profile.json'),
    violations: require('../locales/en/violations.json'),
  },
  hi: {
    common: require('../locales/hi/common.json'),
    complaints: require('../locales/hi/complaints.json'),
    auth: require('../locales/hi/auth.json'),
    profile: require('../locales/hi/profile.json'),
    violations: require('../locales/hi/violations.json'),
  },
  kn: {
    common: require('../locales/kn/common.json'),
    complaints: require('../locales/kn/complaints.json'),
    auth: require('../locales/kn/auth.json'),
    profile: require('../locales/kn/profile.json'),
    violations: require('../locales/kn/violations.json'),
  },
};

export const LANGUAGES = ['en', 'hi', 'kn'] as const;
export type Language = (typeof LANGUAGES)[number];

// Locale for dates and numbers: the app is for Indian cities, so English uses en-IN
// (18/12/2026, not the US 12/18/2026)
export const dateLocale = (language: string) => `${language.split('-')[0]}-IN`;
const LANGUAGE_KEY = 'app_language';

const isSupported = (code: string | null | undefined): code is Language =>
  !!code && (LANGUAGES as readonly string[]).includes(code);

// Device language on first run (if supported), otherwise English
const deviceLanguage = getLocales()[0]?.languageCode;

i18n.use(initReactI18next).init({
  resources,
  lng: isSupported(deviceLanguage) ? deviceLanguage : 'en',
  fallbackLng: 'en',
  ns: ['common', 'complaints', 'auth', 'profile', 'violations'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});

// A language the user picked in Profile overrides the device language
SecureStore.getItemAsync(LANGUAGE_KEY)
  .then((stored) => {
    if (isSupported(stored) && stored !== i18n.language) i18n.changeLanguage(stored);
  })
  .catch(() => {});

export async function setLanguage(language: Language) {
  await i18n.changeLanguage(language);
  await SecureStore.setItemAsync(LANGUAGE_KEY, language).catch(() => {});
}

export default i18n;
