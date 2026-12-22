import { useEffect, useState } from 'react';
import { spendCoins } from './useCoins';

/* ============ market katalogi ============ */

export interface BadgeDef {
  key: string;
  label: string;
  price: number;
  tone: string;
}
export const MARKET_BADGES: BadgeDef[] = [
  { key: 'vip', label: 'VIP Toj', price: 500, tone: '#f5b301' },
  { key: 'legend', label: 'Legend Olov', price: 700, tone: '#fb923c' },
  { key: 'diamond', label: 'Olmos Creator', price: 1000, tone: '#38bdf8' },
  { key: 'rocket', label: 'Raketa', price: 300, tone: '#a855f7' },
];

export interface ChatThemeDef {
  key: string;
  label: string;
  price: number;
  gradient: string;
}
export const CHAT_THEMES: ChatThemeDef[] = [
  { key: 'gold', label: 'Oltin Gradient', price: 250, gradient: 'linear-gradient(135deg, #f5b301, #ffd75e)' },
  { key: 'cyber', label: 'Neon Kiberpank', price: 350, gradient: 'linear-gradient(135deg, #22d3ee, #a855f7)' },
  { key: 'emerald', label: "Zumrad O'rmon", price: 300, gradient: 'linear-gradient(135deg, #059669, #34d399)' },
];

export type BoosterKey = 'top' | 'double' | 'wheel';
export const BOOSTERS: { key: BoosterKey; label: string; desc: string; price: number }[] = [
  { key: 'top', label: "Postni TOP'ga chiqarish chiptasi", desc: 'Postingizni TOP ro\'yxatiga chiqaradi', price: 150 },
  { key: 'double', label: '2x Tanga rejimi', desc: '6 soat davomida like va postlardan 2 barobar tanga', price: 300 },
  { key: 'wheel', label: "Qo'shimcha Omad G'ildiragi chiptasi", desc: "Omad g'ildiragini aylantirish uchun chipta", price: 100 },
];

/* ============ saqlash ============ */

const KEYS = {
  badges: 'instazamin_badges_owned',
  badge: 'instazamin_badge',
  themes: 'instazamin_chatthemes_owned',
  theme: 'instazamin_chattheme',
  boosters: 'instazamin_boosters',
};
const EVENT = 'iz:market';

export interface Boosters {
  topTicket: number;
  doubleUntil: number;
  wheelTickets: number;
}

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
};

/* ---- nishonlar ---- */
export const getOwnedBadges = (): string[] => readJson(KEYS.badges, []);
export const getEquippedBadge = (): string => localStorage.getItem(KEYS.badge) || '';
export function equipBadge(key: string) {
  if (key) localStorage.setItem(KEYS.badge, key);
  else localStorage.removeItem(KEYS.badge);
  window.dispatchEvent(new Event(EVENT));
}
export function buyBadge(key: string): boolean {
  const def = MARKET_BADGES.find((b) => b.key === key);
  if (!def) return false;
  const owned = getOwnedBadges();
  if (owned.includes(key)) return false;
  if (!spendCoins(def.price)) return false;
  write(KEYS.badges, [...owned, key]);
  equipBadge(key);
  return true;
}

/** Millioner uchun bepul nishon. */
export function grantBadge(key: string) {
  const owned = getOwnedBadges();
  if (!owned.includes(key)) write(KEYS.badges, [...owned, key]);
  equipBadge(key);
}

/* ---- chat ranglari ---- */
export const getOwnedThemes = (): string[] => readJson(KEYS.themes, []);
export const getEquippedTheme = (): string => localStorage.getItem(KEYS.theme) || '';
export function equipTheme(key: string) {
  if (key) localStorage.setItem(KEYS.theme, key);
  else localStorage.removeItem(KEYS.theme);
  window.dispatchEvent(new Event(EVENT));
}
export function buyTheme(key: string): boolean {
  const def = CHAT_THEMES.find((t) => t.key === key);
  if (!def) return false;
  const owned = getOwnedThemes();
  if (owned.includes(key)) return false;
  if (!spendCoins(def.price)) return false;
  write(KEYS.themes, [...owned, key]);
  equipTheme(key);
  return true;
}

/** Millioner uchun bepul chat rangi. */
export function grantTheme(key: string) {
  const owned = getOwnedThemes();
  if (!owned.includes(key)) write(KEYS.themes, [...owned, key]);
  equipTheme(key);
}

/* ---- kuchaytirgichlar ---- */
export const getBoosters = (): Boosters =>
  readJson(KEYS.boosters, { topTicket: 0, doubleUntil: 0, wheelTickets: 0 });

export function buyBooster(kind: BoosterKey): boolean {
  const def = BOOSTERS.find((b) => b.key === kind);
  if (!def) return false;
  if (!spendCoins(def.price)) return false;
  const b = getBoosters();
  if (kind === 'top') b.topTicket += 1;
  if (kind === 'wheel') b.wheelTickets += 1;
  if (kind === 'double') b.doubleUntil = Date.now() + 6 * 60 * 60 * 1000;
  write(KEYS.boosters, b);
  return true;
}

export function consumeBooster(kind: 'top' | 'wheel'): boolean {
  const b = getBoosters();
  if (kind === 'top' && b.topTicket > 0) b.topTicket -= 1;
  else if (kind === 'wheel' && b.wheelTickets > 0) b.wheelTickets -= 1;
  else return false;
  write(KEYS.boosters, b);
  return true;
}

/** 2x tanga rejimi faolmi. */
export function isDoubleCoins(): boolean {
  return getBoosters().doubleUntil > Date.now();
}

/** Market holati (barcha komponentlarda sinxron). */
export function useMarket() {
  const [state, setState] = useState(() => ({
    ownedBadges: getOwnedBadges(),
    badge: getEquippedBadge(),
    ownedThemes: getOwnedThemes(),
    theme: getEquippedTheme(),
    boosters: getBoosters(),
  }));

  useEffect(() => {
    const sync = () =>
      setState({
        ownedBadges: getOwnedBadges(),
        badge: getEquippedBadge(),
        ownedThemes: getOwnedThemes(),
        theme: getEquippedTheme(),
        boosters: getBoosters(),
      });
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return state;
}
