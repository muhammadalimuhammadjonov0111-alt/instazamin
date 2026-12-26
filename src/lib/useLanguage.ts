import { useEffect, useState } from 'react';
import { LANGS, translations, type Lang } from '../data/translations';

const KEY = 'instazamin_lang';
const EVENT = 'iz:lang';

const SUPPORTED: Lang[] = ['uz', 'kz', 'ru', 'en', 'tr', 'ar', 'de', 'es', 'fr', 'it', 'ko', 'ja'];

export function normalizeLang(value: string | null): Lang {
  if (value && (SUPPORTED as string[]).includes(value)) return value as Lang;
  return 'uz';
}

export function getLang(): Lang {
  return normalizeLang(localStorage.getItem(KEY));
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event(EVENT));
}

/** Joriy tildagi tarjima (komponentdan tashqarida ham ishlaydi). */
export function t(key: string, fallback?: string): string {
  const lang = getLang();
  return translations[lang]?.[key] ?? translations.uz[key] ?? fallback ?? key;
}

export function langLabel(lang: Lang): string {
  return LANGS.find((l) => l.key === lang)?.label ?? lang;
}

/** Til holati - tanlanganda butun ilova darhol yangilanadi. */
export function useLang() {
  const [lang, setLangState] = useState<Lang>(getLang);

  useEffect(() => {
    const sync = () => setLangState(getLang());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { lang, setLang, t: (key: string, fallback?: string) => translations[lang]?.[key] ?? translations.uz[key] ?? fallback ?? key };
}
