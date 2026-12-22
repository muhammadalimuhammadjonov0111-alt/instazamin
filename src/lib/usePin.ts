import { useEffect, useState } from 'react';

const KEY = 'instazamin_pin';
const SESSION = 'instazamin_pin_unlocked';
const EVENT = 'iz:pin';

export function getPin(): string {
  return localStorage.getItem(KEY) || '';
}

export function isUnlocked(): boolean {
  return !getPin() || sessionStorage.getItem(SESSION) === '1';
}

/** PIN o'rnatadi/o'chiradi. O'rnatilganda joriy sessiya ochiq qoladi. */
export function setPin(pin: string) {
  if (pin) {
    localStorage.setItem(KEY, pin);
    sessionStorage.setItem(SESSION, '1');
  } else {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(SESSION);
  }
  window.dispatchEvent(new Event(EVENT));
}

export function unlock(pin: string): boolean {
  if (pin !== getPin()) return false;
  sessionStorage.setItem(SESSION, '1');
  window.dispatchEvent(new Event(EVENT));
  return true;
}

/** Hoziroq qulflash (keyingi ochilishda PIN so'raladi). */
export function lockNow() {
  sessionStorage.removeItem(SESSION);
  window.dispatchEvent(new Event(EVENT));
}

export function usePin() {
  const [state, setState] = useState(() => ({ pin: getPin(), unlocked: isUnlocked() }));
  useEffect(() => {
    const sync = () => setState({ pin: getPin(), unlocked: isUnlocked() });
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return state;
}
