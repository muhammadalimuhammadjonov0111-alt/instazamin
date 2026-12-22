import { useEffect, useState } from 'react';
import { addCoins } from './useCoins';

/** 1-7 kun uchun ortib boruvchi mukofotlar (keyin yana takrorlanadi). */
export const DAILY_REWARDS = [800, 1500, 2200, 3100, 4500, 5300, 7200];

const KEY = 'instazamin_daily_bonus';
const EVENT = 'iz:daily';

interface DailyState {
  lastClaim: string;
  day: number;
}

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

function read(): DailyState | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

/** Navbatdagi kun raqami (1-7) yoki 0 - bugun allaqachon olingan. */
export function pendingDay(): number {
  const state = read();
  if (!state) return 1;
  if (state.lastClaim === today()) return 0;
  return state.lastClaim === yesterday() ? (state.day % 7) + 1 : 1;
}

/** Kunlik mukofotni oladi va qo'shadi. */
export function claimDaily(): number {
  const day = pendingDay();
  if (!day) return 0;
  const reward = DAILY_REWARDS[day - 1];
  localStorage.setItem(KEY, JSON.stringify({ lastClaim: today(), day }));
  addCoins(reward);
  window.dispatchEvent(new Event(EVENT));
  return reward;
}

/** Joriy streak kuni (1-7). */
export function getStreakDay(): number {
  return read()?.day ?? 1;
}

export function useDailyBonus() {
  const [day, setDay] = useState(pendingDay);
  useEffect(() => {
    const sync = () => setDay(pendingDay());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return day;
}
