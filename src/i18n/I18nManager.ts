import { EventBus } from '../core/EventBus';
import { en } from './en';
import { es } from './es';
import type { Locale } from '../core/types';

export type TranslationKey = keyof typeof en;

const STORAGE_KEY = 'last_trace_locale';

const DICTIONARIES: Record<Locale, Record<string, string>> = {
  en,
  es,
};

function readSavedLocale(): Locale {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const value = window.localStorage.getItem(STORAGE_KEY);
      if (value === 'en' || value === 'es') return value;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return 'es';
}

function saveLocale(locale: Locale): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, locale);
    }
  } catch {
    // Ignore storage access errors.
  }
}

class I18nManagerClass {
  private locale: Locale = readSavedLocale();

  getLocale(): Locale {
    return this.locale;
  }

  setLocale(locale: Locale, emit = true): void {
    if (this.locale === locale) return;
    this.locale = locale;
    saveLocale(locale);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    if (emit) {
      EventBus.emit('locale:changed', locale);
    }
  }

  toggleLocale(): Locale {
    const next: Locale = this.locale === 'es' ? 'en' : 'es';
    this.setLocale(next);
    return next;
  }

  t(key: string, params?: Record<string, string | number>): string {
    const dict = DICTIONARIES[this.locale];
    let text = dict[key] ?? DICTIONARIES.en[key] ?? key;
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replaceAll(`{${paramKey}}`, String(paramValue));
      }
    }
    return text;
  }
}

export const I18nManager = new I18nManagerClass();
export const t = (key: string, params?: Record<string, string | number>): string =>
  I18nManager.t(key, params);
