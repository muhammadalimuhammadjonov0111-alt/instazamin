import { useEffect, useState } from 'react';

const KEY = 'instazamin_coins';
const EVENT = 'iz:coins';
const START_BALANCE = 20;

export function getCoins(): number {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return START_BALANCE;
  const n = Number(raw);
  return Number.isFinite(n) ? n : START_BALANCE;
}

function writeCoins(value: number) {
  localStorage.setItem(KEY, String(Math.max(0, Math.round(value))));
  window.dispatchEvent(new Event(EVENT));
}

/** Tanga qo'shadi va ekranda "+N" animatsiyasini chaqiradi. */
export function addCoins(amount: number, origin?: { x: number; y: number }) {
  if (!amount) return;
  writeCoins(getCoins() + amount);
  window.dispatchEvent(
    new CustomEvent('iz:coin-burst', { detail: { amount: Math.abs(amount), negative: false, ...origin } })
  );
}

/** Tangani qaytarib oladi (0 dan pastga tushmaydi) va qizil "-N" ko'rsatadi. */
export function removeCoins(amount: number, origin?: { x: number; y: number }) {
  if (!amount) return;
  writeCoins(getCoins() - amount);
  window.dispatchEvent(
    new CustomEvent('iz:coin-burst', { detail: { amount: Math.abs(amount), negative: true, ...origin } })
  );
}

/** Tanga sarflaydi; yetarli bo'lmasa false. */
export function spendCoins(amount: number): boolean {
  if (getCoins() < amount) return false;
  writeCoins(getCoins() - amount);
  return true;
}

/** Joriy tanga balansi (barcha komponentlarda sinxron). */
export function useCoins(): number {
  const [balance, setBalance] = useState(getCoins);
  useEffect(() => {
    const sync = () => setBalance(getCoins());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return balance;
}
