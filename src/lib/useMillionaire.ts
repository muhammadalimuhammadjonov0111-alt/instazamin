import { useEffect, useState } from 'react';

export const MILLION_GOAL = 1_000_000;
const KEY = 'instazamin_millionaire';
const EVENT = 'iz:millionaire';

/** Foydalanuvchi millioner maqomiga erishganmi (umrbod saqlanadi). */
export function isMillionaire(): boolean {
  return localStorage.getItem(KEY) === '1';
}

export function markMillionaire() {
  localStorage.setItem(KEY, '1');
  window.dispatchEvent(new Event(EVENT));
}

export function useMillionaire(): boolean {
  const [flag, setFlag] = useState(isMillionaire);
  useEffect(() => {
    const sync = () => setFlag(isMillionaire());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return flag;
}
