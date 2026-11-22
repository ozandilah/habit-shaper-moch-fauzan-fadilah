import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type MessageKey } from './en.ts';
import { id, idServerMessages } from './id.ts';

export type Language = 'en' | 'id';
type Params = Record<string, string | number>;

const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { en, id };
const LOCALES: Record<Language, string> = { en: 'en-US', id: 'id-ID' };
const STORAGE_KEY = 'habit-shaper.language';

interface I18n {
  language: Language;
  /** BCP 47 locale for Intl date formatting. */
  locale: string;
  setLanguage: (language: Language) => void;
  /** Translates a key. Pass `count` to pick the `_one` / `_other` plural form. */
  t: (key: MessageKey | PluralBase, params?: Params) => string;
  /** Translates an English validation message returned by the API. */
  tServer: (message: string) => string;
}

// Keys like 'common.days' that exist only as 'common.days_one' / 'common.days_other'.
type PluralBase = MessageKey extends infer K ? (K extends `${infer Base}_one` ? Base : never) : never;

const I18nContext = createContext<I18n | null>(null);

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // Storage unavailable (private mode): fall through to the browser language.
  }
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }, []);

  const value = useMemo<I18n>(() => {
    const dictionary = DICTIONARIES[language];
    const t: I18n['t'] = (key, params) => {
      let resolved = key as string;
      if (params && typeof params.count === 'number') {
        const form = `${key}_${params.count === 1 ? 'one' : 'other'}`;
        if (form in dictionary) resolved = form;
      }
      const template = dictionary[resolved as MessageKey] ?? en[resolved as MessageKey] ?? resolved;
      return interpolate(template, params);
    };
    const tServer = (message: string) => (language === 'id' ? (idServerMessages[message] ?? message) : message);
    return { language, locale: LOCALES[language], setLanguage, t, tServer };
  }, [language, setLanguage]);

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const i18n = use(I18nContext);
  if (!i18n) throw new Error('useI18n must be used inside <I18nProvider>');
  return i18n;
}
