import { useEffect, useState } from 'react';

const KEY = 'instazamin_pins';
const EVENT = 'iz:pins';
const LIMIT = 3;

type PinMap = Record<string, string[]>;

function read(): PinMap {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function getPins(username: string): string[] {
  return read()[username] || [];
}

/** Postni profil tepasiga qadash (ko'pi bilan 3 ta). */
export function togglePin(username: string, postId: number | string): { ok: boolean; pinned: boolean } {
  if (!username) return { ok: false, pinned: false };
  const map = read();
  const list = map[username] || [];
  const id = String(postId);
  if (list.includes(id)) {
    map[username] = list.filter((x) => x !== id);
    localStorage.setItem(KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(EVENT));
    return { ok: true, pinned: false };
  }
  if (list.length >= LIMIT) return { ok: false, pinned: false };
  map[username] = [...list, id];
  localStorage.setItem(KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(EVENT));
  return { ok: true, pinned: true };
}

export function usePins(username?: string) {
  const [pins, setPins] = useState<string[]>(() => (username ? getPins(username) : []));

  useEffect(() => {
    const sync = () => setPins(username ? getPins(username) : []);
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [username]);

  return { pins, toggle: (id: number | string) => togglePin(username || '', id) };
}
