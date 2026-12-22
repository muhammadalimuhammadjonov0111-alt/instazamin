import { useEffect, useRef } from 'react';

/**
 * Apple/Linear uslubidagi "cursor spotlight": karta qiyshaymaydi,
 * faqat ramkasi bo'ylab kursor turgan joyda mayin nur yaltiraydi.
 */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(hover: none)').matches) return;

    el.classList.add('spotlight');
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--sx', `${x.toFixed(1)}%`);
        el.style.setProperty('--sy', `${y.toFixed(1)}%`);
      });
    };

    el.addEventListener('pointermove', onMove);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.classList.remove('spotlight');
    };
  }, []);

  return ref;
}
