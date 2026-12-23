import { useEffect, useState } from 'react';

const KEY = 'instazamin_close_friends';
const EVENT = 'iz:close-friends';

export function getCloseFriends(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function toggleCloseFriend(username: string) {
  const list = getCloseFriends();
  const next = list.includes(username) ? list.filter((u) => u !== username) : [...list, username];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function isCloseFriend(username: string): boolean {
  return getCloseFriends().includes(username);
}

export function useCloseFriends() {
  const [friends, setFriends] = useState<string[]>(getCloseFriends);
  useEffect(() => {
    const sync = () => setFriends(getCloseFriends());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return { friends, toggle: toggleCloseFriend };
}
