import { useEffect, useState } from 'react';
import { spendCoins } from './useCoins';

export interface FrameDef {
  key: string;
  label: string;
  price: number;
}

export const FRAMES: FrameDef[] = [
  { key: 'neon', label: 'Neon', price: 300 },
  { key: 'gold', label: 'Oltin', price: 500 },
  { key: 'fire', label: 'Olov', price: 800 },
  { key: 'emerald', label: 'Zumrad', price: 400 },
  { key: 'rainbow', label: 'Kamalak', price: 600 },
  { key: 'cosmic', label: 'Kosmik', price: 800 },
];

const OWNED_KEY = 'instazamin_frames_owned';
const EQUIPPED_KEY = 'instazamin_frame';
const EVENT = 'iz:frames';

export function getOwnedFrames(): string[] {
  try {
    return JSON.parse(localStorage.getItem(OWNED_KEY) || '[]');
  } catch {
    return [];
  }
}

export function getEquippedFrame(): string {
  return localStorage.getItem(EQUIPPED_KEY) || '';
}

export function equipFrame(key: string) {
  if (key) localStorage.setItem(EQUIPPED_KEY, key);
  else localStorage.removeItem(EQUIPPED_KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** Tangaga ramka sotib oladi va darhol taqadi. */
export function buyFrame(key: string): boolean {
  const def = FRAMES.find((f) => f.key === key);
  if (!def) return false;
  const owned = getOwnedFrames();
  if (owned.includes(key)) return false;
  if (!spendCoins(def.price)) return false;
  localStorage.setItem(OWNED_KEY, JSON.stringify([...owned, key]));
  equipFrame(key);
  window.dispatchEvent(new Event(EVENT));
  return true;
}

/** Millioner uchun bepul ramka. */
export function grantFrame(key: string) {
  const owned = getOwnedFrames();
  if (!owned.includes(key)) localStorage.setItem(OWNED_KEY, JSON.stringify([...owned, key]));
  equipFrame(key);
}

/** Egalik qilingan va taqilgan ramkalar holati. */
export function useFrames() {
  const [owned, setOwned] = useState<string[]>(getOwnedFrames);
  const [equipped, setEquipped] = useState<string>(getEquippedFrame);

  useEffect(() => {
    const sync = () => {
      setOwned(getOwnedFrames());
      setEquipped(getEquippedFrame());
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { owned, equipped };
}
