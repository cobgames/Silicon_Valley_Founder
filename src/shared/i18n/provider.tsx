import React from 'react';
import type { MessageKey } from './schema';
import { enUSMessages } from './messages/en-US';
import { zhCNMessages } from './messages/zh-CN';
import { DEFAULT_LOCALE, type LocaleCode } from './types';
import { getRuntimeLocale, setRuntimeLocale, subscribeLocale } from './runtime';

type TranslationPrimitive = string | number;

export type TranslationValues = Record<string, TranslationPrimitive>;

interface I18nContextValue {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  t: (key: MessageKey | string, values?: TranslationValues, fallback?: string) => string;
  formatDateTime: (input: number | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  isZh: boolean;
  isEn: boolean;
}

const MESSAGE_TABLE = {
  'zh-CN': zhCNMessages,
  'en-US': enUSMessages,
} satisfies Record<LocaleCode, Record<string, string>>;

const I18nContext = React.createContext<I18nContextValue | null>(null);

function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, token: string) => {
    const value = values[token];
    return value === undefined || value === null ? '' : String(value);
  });
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = React.useState<LocaleCode>(() => getRuntimeLocale());

  React.useEffect(() => {
    return subscribeLocale((nextLocale) => {
      setLocaleState(nextLocale);
    });
  }, []);

  const setLocale = React.useCallback((nextLocale: LocaleCode) => {
    const resolved = setRuntimeLocale(nextLocale, {
      persist: true,
      syncUrl: true,
      notify: true,
    });
    setLocaleState(resolved);
  }, []);

  const value = React.useMemo<I18nContextValue>(() => {
    const currentMessages = MESSAGE_TABLE[locale] || MESSAGE_TABLE[DEFAULT_LOCALE];
    const fallbackMessages = MESSAGE_TABLE[DEFAULT_LOCALE];

    const t = (key: MessageKey | string, values?: TranslationValues, fallback?: string) => {
      const messageKey = String(key || '').trim();
      if (!messageKey) return '';
      const messages = currentMessages as Record<string, string | undefined>;
      const fallbackMap = fallbackMessages as Record<string, string | undefined>;
      const resolvedTemplate =
        messages[messageKey] || fallbackMap[messageKey] || fallback || messageKey;
      return interpolate(resolvedTemplate, values);
    };

    const formatDateTime = (input: number | Date, options?: Intl.DateTimeFormatOptions) => {
      const date = input instanceof Date ? input : new Date(input);
      if (Number.isNaN(date.getTime())) return '';
      return new Intl.DateTimeFormat(locale, options).format(date);
    };

    const formatNumber = (input: number, options?: Intl.NumberFormatOptions) => {
      return new Intl.NumberFormat(locale, options).format(input);
    };

    return {
      locale,
      setLocale,
      t,
      formatDateTime,
      formatNumber,
      isZh: locale === 'zh-CN',
      isEn: locale === 'en-US',
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18nContext(): I18nContextValue {
  const context = React.useContext(I18nContext);
  if (!context) {
    throw new Error('useI18nContext must be used within I18nProvider');
  }
  return context;
}
