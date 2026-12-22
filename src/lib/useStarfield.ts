import { useEffect, useState } from 'react';

const KEY = 'instazamin_starfield';
const EVENT = 'iz:starfield';

/** Yulduzli tun rejimi - localStorage'da saqlanadi va sahifalar orasida sinxron. */
export function useStarfield() {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) === '1');

  useEffect(() => {
    const sync = () => setOn(localStorage.getItem(KEY) === '1');
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = () => {
    const next = !on;
    localStorage.setItem(KEY, next ? '1' : '0');
    setOn(next);
    window.dispatchEvent(new Event(EVENT));
  };

  return [on, toggle] as const;
}
