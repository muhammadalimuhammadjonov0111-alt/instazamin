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

/* ---- xabar id bo'yicha zaxira belgi (refreshdan keyin ham saqlanadi) ---- */
const ID_EVENT = EVENT;
const idKey = (me: string) => `iz_read_msgs_${me}`;

export function getReadIds(me: string): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(idKey(me)) || '{}');
  } catch {
    return {};
  }
}

export function getReadId(me: string, partner: string): number {
  return getReadIds(me)[partner] || 0;
}

export function markReadId(me: string, partner: string, id: number) {
  if (!me || !partner || !id) return;
  const map = getReadIds(me);
  if ((map[partner] || 0) >= id) return;
  map[partner] = id;
  localStorage.setItem(idKey(me), JSON.stringify(map));
  window.dispatchEvent(new Event(ID_EVENT));
}
