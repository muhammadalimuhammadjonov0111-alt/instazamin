import { useEffect, useState } from 'react';

const KEY = 'instazamin_read_state';
const EVENT = 'iz:read-state';

type ReadMap = Record<string, string>;

export function getReadMap(): ReadMap {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

/** Suhbat ochilganda o'sha odamning xabarlari o'qilgan deb belgilanadi. */
export function markConversationRead(partner: string) {
  const map = getReadMap();
  map[partner] = new Date().toISOString();
  localStorage.setItem(KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(EVENT));
}

/** Oxirgi xabar o'qilgan vaqtdan keyinmi. */
export function isUnreadFrom(partner: string, lastAt?: string | null): boolean {
  if (!lastAt) return false;
  const seen = getReadMap()[partner];
  return !seen || new Date(lastAt).getTime() > new Date(seen).getTime();
}

export function useReadMap(): ReadMap {
  const [map, setMap] = useState(getReadMap);
  useEffect(() => {
    const sync = () => setMap(getReadMap());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return map;
}
