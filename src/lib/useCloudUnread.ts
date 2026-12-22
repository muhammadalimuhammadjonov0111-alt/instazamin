import { useEffect, useState } from 'react';

const KEY = 'instazamin_cloud_unread';
const EVENT = 'iz:cloud-unread';

export function getCloudUnread(): number {
  return Number(localStorage.getItem(KEY) || 0);
}

export function bumpCloudUnread(): void {
  localStorage.setItem(KEY, String(getCloudUnread() + 1));
  window.dispatchEvent(new Event(EVENT));
}

export function resetCloudUnread(): void {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** O'qilmagan bulutli xabarlar soni (jonli). */
export function useCloudUnread(): number {
  const [count, setCount] = useState(getCloudUnread);
  useEffect(() => {
    const sync = () => setCount(getCloudUnread());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return count;
}
