import {
  DEFAULT_LOCALE,
  LOCALE_QUERY_KEY,
  LOCALE_STORAGE_KEY,
  type LocaleCode,
  normalizeLocale,
} from './types';

export interface SetLocaleOptions {
  persist?: boolean;
  syncUrl?: boolean;
  notify?: boolean;
}

type LocaleListener = (locale: LocaleCode) => void;

const listeners = new Set<LocaleListener>();

function readLocaleFromUrl(): LocaleCode | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return normalizeLocale(params.get(LOCALE_QUERY_KEY));
}

function readLocaleFromStorage(): LocaleCode | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readLocaleFromNavigator(): LocaleCode | null {
  if (typeof navigator === 'undefined') return null;
  return normalizeLocale(navigator.language);
}

function persistLocale(locale: LocaleCode) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore persistence failures.
  }
}

function syncLocaleToUrl(locale: LocaleCode) {
  if (typeof window === 'undefined') return;
  const next = new URL(window.location.href);
  next.searchParams.set(LOCALE_QUERY_KEY, locale);
  const nextHref = `${next.pathname}?${next.searchParams.toString()}${next.hash}`;
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextHref !== currentHref) {
    window.history.replaceState(null, '', nextHref);
  }
}

export function resolveInitialLocale(): LocaleCode {
  const fromUrl = readLocaleFromUrl();
  if (fromUrl) {
    persistLocale(fromUrl);
    return fromUrl;
  }

  const fromStorage = readLocaleFromStorage();
  if (fromStorage) return fromStorage;

  const fromNavigator = readLocaleFromNavigator();
  if (fromNavigator) return fromNavigator;

  return DEFAULT_LOCALE;
}

let runtimeLocale: LocaleCode = resolveInitialLocale();

export function getRuntimeLocale(): LocaleCode {
  return runtimeLocale;
}

export function setRuntimeLocale(locale: LocaleCode, options: SetLocaleOptions = {}): LocaleCode {
  const normalized = normalizeLocale(locale) || DEFAULT_LOCALE;
  const persist = options.persist !== false;
  const syncUrl = options.syncUrl !== false;
  const notify = options.notify !== false;

  runtimeLocale = normalized;

  if (persist) {
    persistLocale(normalized);
  }
  if (syncUrl) {
    syncLocaleToUrl(normalized);
  }

  if (notify) {
    listeners.forEach((listener) => listener(normalized));
  }

  return normalized;
}

export function subscribeLocale(listener: LocaleListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resolveLocaleFromInput(input: unknown): LocaleCode {
  return normalizeLocale(input) || DEFAULT_LOCALE;
}
