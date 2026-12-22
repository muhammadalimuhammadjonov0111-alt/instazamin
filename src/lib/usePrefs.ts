import { useEffect, useState } from 'react';

export interface Prefs {
  notifLikes: boolean;
  notifComments: boolean;
  notifMessages: boolean;
  notifCoins: boolean;
  autoplay: boolean;
  dataSaver: boolean;
}

const KEY = 'instazamin_prefs';
const EVENT = 'iz:prefs';

const DEFAULTS: Prefs = {
  notifLikes: true,
  notifComments: true,
  notifMessages: true,
  notifCoins: true,
  autoplay: true,
  dataSaver: false,
};

export function getPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULTS;
  }
}

export function setPref(key: keyof Prefs, value: boolean) {
  const next = { ...getPrefs(), [key]: value };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function usePrefs(): Prefs {
  const [prefs, setPrefs] = useState(getPrefs);
  useEffect(() => {
    const sync = () => setPrefs(getPrefs());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return prefs;
}
