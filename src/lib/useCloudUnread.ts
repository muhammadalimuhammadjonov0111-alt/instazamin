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

const NKEY = 'instazamin_cloud_notif_unread';
const NEVENT = 'iz:cloud-notif';

export function getCloudNotifUnread(): number {
  return Number(localStorage.getItem(NKEY) || 0);
}
export function bumpCloudNotifUnread(): void {
  localStorage.setItem(NKEY, String(getCloudNotifUnread() + 1));
  window.dispatchEvent(new Event(NEVENT));
}
export function resetCloudNotifUnread(): void {
  localStorage.removeItem(NKEY);
  window.dispatchEvent(new Event(NEVENT));
}
export function useCloudNotifUnread(): number {
  const [count, setCount] = useState(getCloudNotifUnread);
  useEffect(() => {
    const sync = () => setCount(getCloudNotifUnread());
    window.addEventListener(NEVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(NEVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return count;
}
