import { useEffect, useState } from 'react';

/** Qiymatni localStorage'da saqlaydigan useState (draft, filtr, oxirgi bo'lim uchun). */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* xotira to'lgan bo'lishi mumkin - jim o'tamiz */
    }
  }, [key, value]);

  return [value, setValue] as const;
}
