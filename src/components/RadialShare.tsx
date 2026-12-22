import { useCallback, useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import '../styles/radial-share.css';

export interface RadialItem {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string; size?: number | string }>;
  onClick: () => void;
  tone?: string;
}

interface RadialShareProps {
  items: RadialItem[];
  trigger?: ReactNode;
  className?: string;
  title?: string;
  direction?: 'up' | 'down';
}

const RADIUS = 92;

/**
 * Yelpig'ichsimon (radial) ulashish menyusi.
 * 5 ta dumaloq tugma 60ms kechikish bilan prujinali otilib chiqadi,
 * qayta bosilganda yoki tashqariga bosilganda silliq yig'iladi.
 */
export function RadialShare({
  items,
  trigger,
  className = 'icon-btn',
  title = 'Ulashish',
  direction = 'up',
}: RadialShareProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const close = useCallback(() => {
    if (phaseRef.current !== 'open') return;
    phaseRef.current = 'closing';
    setPhase('closing');
    window.setTimeout(() => {
      phaseRef.current = 'closed';
      setPhase('closed');
    }, 260);
  }, []);

  const toggle = () => {
    if (phase === 'open') {
      close();
      return;
    }
    if (phase !== 'closed') return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = RADIUS + 26;
    setPos({
      x: Math.min(window.innerWidth - margin, Math.max(margin, rect.left + rect.width / 2)),
      y: Math.min(window.innerHeight - margin, Math.max(margin, rect.top + rect.height / 2)),
    });
    setPhase('open');
  };

  useEffect(() => {
    if (phase === 'closed') return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (btnRef.current?.contains(target) || target.closest('.radial-fan')) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const onScroll = () => close();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [phase, close]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`${className}${phase === 'open' ? ' radial-active' : ''}`}
        title={title}
        aria-label={title}
        aria-expanded={phase === 'open'}
        onClick={toggle}
      >
        {trigger}
      </button>

      {(phase === 'open' || phase === 'closing') &&
        createPortal(
          <div className={`radial-fan${phase === 'closing' ? ' closing' : ''}`} style={{ left: pos.x, top: pos.y }}>
            {items.map((item, i) => {
              const n = items.length;
              const angle = 160 - (140 * i) / Math.max(1, n - 1);
              const rad = (angle * Math.PI) / 180;
              const x = Math.cos(rad) * RADIUS;
              const y = Math.sin(rad) * RADIUS * (direction === 'up' ? -1 : 1);
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`radial-item tone-${item.tone || 'default'}`}
                  style={
                    {
                      '--tx': `${x.toFixed(1)}px`,
                      '--ty': `${y.toFixed(1)}px`,
                      '--delay': `${i * 60}ms`,
                      '--i': i,
                    } as CSSProperties
                  }
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => {
                    item.onClick();
                    close();
                  }}
                >
                  <Icon />
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
