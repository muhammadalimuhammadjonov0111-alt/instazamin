import { useEffect, useState } from 'react';
import {
  Car,
  Coffee,
  Code,
  Mountain,
  Music,
  Plane,
  Shirt,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';

export interface Interest {
  key: string;
  label: string;
  Icon: LucideIcon;
  keywords: string[];
}

/** Qiziqishlar va ularga mos kalit so'zlar (kontentni saralash uchun). */
export const INTERESTS: Interest[] = [
  { key: 'travel', label: 'Sayohat', Icon: Plane, keywords: ['sayohat', 'travel', 'chorvoq', 'samarqand', 'buxoro', 'xiva', 'tog', 'manzil'] },
  { key: 'food', label: 'Taomlar', Icon: UtensilsCrossed, keywords: ['osh', 'taom', 'plov', 'kofe', 'choy', 'non', 'shirinlik', 'oshxona'] },
  { key: 'auto', label: 'Avtomobil', Icon: Car, keywords: ['avto', 'car', 'mashina', 'test-drive', 'model'] },
  { key: 'tech', label: 'Texnologiya', Icon: Code, keywords: ['kod', 'dastur', 'it', 'startap', 'tech', 'react', 'frontend'] },
  { key: 'nature', label: 'Tabiat', Icon: Mountain, keywords: ['tabiat', 'tog', 'bahor', 'chimyon', 'gul', 'vodiy', 'tuman'] },
  { key: 'music', label: 'Musiqa', Icon: Music, keywords: ['musiqa', 'reel', 'trek', 'audio', 'qo\'shiq'] },
  { key: 'fashion', label: 'Moda', Icon: Shirt, keywords: ['moda', 'uslub', 'kolleksiya', 'kiyim', 'style'] },
  { key: 'coffee', label: 'Kofe', Icon: Coffee, keywords: ['kofe', 'coffee', 'flat white', 'choy'] },
];

const KEY = 'instazamin_interests';
const EVENT = 'iz:interests';

export function getInterests(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

/** Foydalanuvchi tanlov qilganmi (bo'sh tanlov ham hisoblanadi). */
export function hasChosenInterests(): boolean {
  return localStorage.getItem(KEY) !== null;
}

export function saveInterests(keys: string[]) {
  localStorage.setItem(KEY, JSON.stringify(keys));
  window.dispatchEvent(new Event(EVENT));
}

/** Matn tanlangan qiziqishlardan biriga mos keladimi. */
export function matchesInterests(text: string): boolean {
  const chosen = getInterests();
  if (!chosen.length) return false;
  const t = (text || '').toLowerCase();
  return INTERESTS.filter((i) => chosen.includes(i.key)).some((i) =>
    i.keywords.some((k) => t.includes(k))
  );
}

export function useInterests() {
  const [selected, setSelected] = useState<string[]>(getInterests);
  const [chosen, setChosen] = useState(hasChosenInterests);

  useEffect(() => {
    const sync = () => {
      setSelected(getInterests());
      setChosen(hasChosenInterests());
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { selected, chosen, save: saveInterests };
}
