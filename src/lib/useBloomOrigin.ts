import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

/** Oxirgi bosilgan joy (pointerdown) koordinatasi. */
let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let installed = false;

function ensureListener() {
  if (installed) return;
  installed = true;
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPointer = { x: e.clientX, y: e.clientY };
    },
    true
  );
}

/**
 * Modal/overlay qaysi nuqtadan "ochilib" kelayotganini hisoblaydi:
 * bosilgan joy element ichida foizda transform-origin bo'ladi.
 */
export function useBloomOrigin(ref: RefObject<HTMLElement | null>): CSSProperties {
  const [origin, setOrigin] = useState({
    '--origin-x': '50%',
    '--origin-y': '50%',
  } as CSSProperties);

  useLayoutEffect(() => {
    ensureListener();
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((lastPointer.x - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((lastPointer.y - rect.top) / rect.height) * 100));
    setOrigin({ '--origin-x': `${x}%`, '--origin-y': `${y}%` } as CSSProperties);
  }, [ref]);

  return origin;
}
