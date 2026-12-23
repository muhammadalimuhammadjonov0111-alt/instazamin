import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import '../styles/confetti.css';

const COLORS = ['#e1306c', '#f5b301', '#22d3ee', '#a855f7', '#34d399', '#f97316', '#38bdf8'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  rotate: number;
  shape: 'circle' | 'square' | 'strip';
  drift: number;
}

/** Vazifa bajarilganda ekranga rang-barang konfetti sochadi. */
export function Confetti() {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [bursts, setBursts] = useState<{ id: number; left: number; top: number; color: string }[]>([]);

  useEffect(() => {
    const on = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (detail.fireworks) {
        const batch = Array.from({ length: 3 }, (_, i) => ({
          id: Date.now() + i + Math.random(),
          left: 20 + Math.random() * 60,
          top: 18 + Math.random() * 30,
          color: COLORS[(i * 2) % COLORS.length],
        }));
        setBursts((b) => [...b, ...batch]);
        const ids = new Set(batch.map((x) => x.id));
        window.setTimeout(() => setBursts((b) => b.filter((x) => !ids.has(x.id))), 3200);
      }
      const gold = !!detail.gold;
      const palette = gold ? ['#ffd75e', '#f5b301', '#fbbf24', '#fff3c4', '#eab308'] : COLORS;
      const batch: Piece[] = Array.from({ length: 70 }, (_, i) => ({
        id: Date.now() + i + Math.random(),
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 1.8 + Math.random() * 1.2,
        color: palette[i % palette.length],
        size: 6 + Math.random() * 8,
        rotate: Math.random() * 720 - 360,
        shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'square' : 'strip',
        drift: Math.random() * 120 - 60,
      }));
      setPieces((p) => [...p, ...batch]);
      const ids = new Set(batch.map((b) => b.id));
      window.setTimeout(() => setPieces((p) => p.filter((x) => !ids.has(x.id))), 3600);
    };
    window.addEventListener('iz:confetti', on);
    return () => window.removeEventListener('iz:confetti', on);
  }, []);

  return createPortal(
    <div className="confetti-layer" aria-hidden="true">
      {bursts.map((b) => (
        <span key={b.id} className="fw-burst" style={{ left: `${b.left}%`, top: `${b.top}%`, color: b.color }}>
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ '--a': `${i * 25.7}deg` } as CSSProperties} />
          ))}
        </span>
      ))}
      {pieces.map((p) => (
        <i
          key={p.id}
          className={`confetti ${p.shape}`}
          style={
            {
              left: `${p.left}%`,
              background: p.color,
              width: p.size,
              height: p.shape === 'strip' ? p.size * 2.2 : p.size,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--rot': `${p.rotate}deg`,
              '--drift': `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>,
    document.body
  );
}
