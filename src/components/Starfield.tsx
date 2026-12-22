import { useMemo } from 'react';
import { useStarfield } from '../lib/useStarfield';
import '../styles/starfield.css';

/** Fon bo'ylab miltillovchi yulduzlar va kometalar. */
export function Starfield() {
  const [on] = useStarfield();
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 1 + Math.random() * 2.2,
        delay: Math.random() * 6,
        duration: 3 + Math.random() * 5,
      })),
    []
  );

  if (!on) return null;
  return (
    <div className="starfield" aria-hidden="true">
      {stars.map((s) => (
        <i
          key={s.id}
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
      <span className="comet c1" />
      <span className="comet c2" />
    </div>
  );
}
