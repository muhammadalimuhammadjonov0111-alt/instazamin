import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Snowflake } from 'lucide-react';
import '../styles/new-year.css';

const KEY = 'instazamin_snow';
const EVENT = 'iz:snow';

/** Qor yog'ishi holati (localStorage'da). */
export function useSnow() {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== '0');
  useEffect(() => {
    const sync = () => setOn(localStorage.getItem(KEY) !== '0');
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const toggle = () => {
    const next = !on;
    localStorage.setItem(KEY, next ? '1' : '0');
    setOn(next);
    window.dispatchEvent(new Event(EVENT));
  };
  return [on, toggle] as const;
}

/** Butun ekran bo'ylab yengil yog'ayotgan porloq qor parchalari. */
export function NewYearSnow() {
  const [on] = useSnow();
  const flakes = useMemo(
    () =>
      Array.from({ length: 45 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        delay: Math.random() * 8,
        duration: 6 + Math.random() * 8,
        drift: Math.random() * 60 - 30,
        opacity: 0.35 + Math.random() * 0.6,
      })),
    []
  );

  if (!on) return null;
  return (
    <div className="ny-snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.duration}s`,
              opacity: f.opacity,
              '--drift': `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Qor yog'ishini yoqish/o'chirish tugmasi. */
export function SnowToggle() {
  const [on, toggle] = useSnow();
  return (
    <button
      type="button"
      className={`snow-toggle${on ? ' on' : ''}`}
      onClick={toggle}
      title="Qor yog'ishi"
      aria-label="Qor yog'ishi"
      aria-pressed={on}
    >
      <Snowflake />
    </button>
  );
}
