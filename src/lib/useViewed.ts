import { useEffect, useState } from 'react';

const KEY = 'instazamin_viewed';
const EVENT = 'iz:viewed';

export function getViewedIds(): (string | number)[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function markViewed(id: string | number) {
  const ids = getViewedIds();
  if (ids.includes(id)) return;
  localStorage.setItem(KEY, JSON.stringify([...ids.slice(-400), id]));
  window.dispatchEvent(new Event(EVENT));
}

export function isViewed(id: string | number): boolean {
  return getViewedIds().includes(id);
}

/** Bitta post ko'rilganmi (jonli yangilanadi). */
export function useViewed(id: string | number): boolean {
  const [viewed, setViewed] = useState(() => isViewed(id));
  useEffect(() => {
    const sync = () => setViewed(isViewed(id));
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, [id]);
  return viewed;
}

/** Ko'rilgan postlar soni (hisoblagich uchun). */
export function useViewedCount(): number {
  const [count, setCount] = useState(() => getViewedIds().length);
  useEffect(() => {
    const sync = () => setCount(getViewedIds().length);
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return count;
}
