import { useEffect } from 'react';

/** Bosilganda "sakraydigan" elementlar. */
const SELECTOR = [
  '.story-item',
  '.nav-link',
  '.thumb',
  '.post-media-wrap',
  '.profile-name-row .btn-outline',
  '.rp-follow',
  '.follow-btn',
  '.btn-primary',
  '.admin-toggle',
  '.reel-action-icon',
  '.note-item',
].join(',');

/**
 * Har qanday asosiy interaktiv element bosilganda prujinali bounce.
 * Hech narsa render qilmaydi - faqat global eshituvchi.
 */
export function PressBounce() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(SELECTOR);
      if (!el) return;
      el.classList.remove('bounce-press');
      // reflow - animatsiya qayta boshlanishi uchun
      void el.offsetWidth;
      el.classList.add('bounce-press');
      window.setTimeout(() => el.classList.remove('bounce-press'), 460);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  return null;
}
