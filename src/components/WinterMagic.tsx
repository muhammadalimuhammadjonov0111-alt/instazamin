import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { NewYearGift } from './NewYearGift';
import '../styles/winter-magic.css';

/** Shimol yog'dusi (Aurora Borealis) orqa fon qatlami. */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="aurora-band a1" />
      <span className="aurora-band a2" />
      <span className="aurora-band a3" />
    </div>
  );
}

/** Sichqoncha/barmoq izidan sochiluvchi sehrli uchqunlar. */
export function MagicTrail() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = 0;
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const spark = document.createElement('span');
      spark.className = 'magic-spark';
      spark.style.left = `${e.clientX}px`;
      spark.style.top = `${e.clientY}px`;
      spark.style.setProperty('--dx', `${Math.random() * 26 - 13}px`);
      spark.style.setProperty('--dy', `${10 + Math.random() * 18}px`);
      spark.style.background = Math.random() > 0.5 ? '#ffd75e' : '#93c5fd';
      document.body.appendChild(spark);
      window.setTimeout(() => spark.remove(), 700);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  return null;
}

function msToNewYear() {
  const now = new Date();
  return new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime();
}

/** Yangi yilgacha qolgan vaqtni ko'rsatuvchi jonli tablo. */
export function NewYearCountdown() {
  const [left, setLeft] = useState(msToNewYear);

  useEffect(() => {
    const t = window.setInterval(() => setLeft(msToNewYear()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const total = Math.max(0, left);
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const mins = Math.floor((total % 3600000) / 60000);
  const secs = Math.floor((total % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="ny-countdown">
      <span className="nyc-icon">
        <Sparkles />
      </span>
      <span className="nyc-title">2027-Yilgacha:</span>
      <span className="nyc-units">
        <span>
          <b>{days}</b>
          <small>kun</small>
        </span>
        <span>
          <b>{pad(hours)}</b>
          <small>soat</small>
        </span>
        <span>
          <b>{pad(mins)}</b>
          <small>daqiqa</small>
        </span>
        <span>
          <b>{pad(secs)}</b>
          <small>soniya</small>
        </span>
      </span>
      <span className="nyc-fire" aria-hidden="true">
        <Sparkles />
      </span>
      <NewYearGift compact />
    </div>
  );
}
