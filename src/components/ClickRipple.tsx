import { useEffect } from 'react';
import '../styles/ripple.css';

/**
 * Har qanday tugma yoki havola bosilganda kursor joyida yorug'lik to'lqini chiqaradi.
 * Hech narsa render qilmaydi - faqat global eshituvchi.
 */
export function ClickRipple() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const el = (e.target as HTMLElement | null)?.closest(
        'button, a, [role="button"], .thumb, .story-item'
      );
      if (!el || (el as HTMLButtonElement).disabled) return;
      const rect = el.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;

      const wave = document.createElement('span');
      wave.className = 'click-ripple';
      wave.style.left = `${x}px`;
      wave.style.top = `${y}px`;
      document.body.appendChild(wave);
      window.setTimeout(() => wave.remove(), 700);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  return null;
}
