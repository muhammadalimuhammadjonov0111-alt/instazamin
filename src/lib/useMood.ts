import { useEffect, useState } from 'react';
import { Code, Coffee, Headphones, Plane, type LucideIcon } from 'lucide-react';

export interface Mood {
  key: string;
  label: string;
  Icon: LucideIcon;
}

export const MOODS: Mood[] = [
  { key: 'code', label: 'Kod yozmoqda', Icon: Code },
  { key: 'travel', label: 'Sayohatda', Icon: Plane },
  { key: 'music', label: 'Musiqa tinglamoqda', Icon: Headphones },
  { key: 'tea', label: 'Choy ichmoqda', Icon: Coffee },
];

const KEY = 'instazamin_mood';
const EVENT = 'iz:mood';

export function moodOf(key: string): Mood | undefined {
  return MOODS.find((m) => m.key === key);
}

/** Kayfiyat holati - localStorage'da saqlanadi va sahifalar orasida sinxron bo'ladi. */
export function useMood() {
  const [mood, setMoodState] = useState(() => localStorage.getItem(KEY) || '');

  useEffect(() => {
    const sync = () => setMoodState(localStorage.getItem(KEY) || '');
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setMood = (value: string) => {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
    setMoodState(value);
    window.dispatchEvent(new Event(EVENT));
  };

  return [mood, setMood] as const;
}
