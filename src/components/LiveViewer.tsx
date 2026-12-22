import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Heart, X } from 'lucide-react';
import { Avatar } from './Avatar';
import '../styles/live.css';

export interface LiveItem {
  id: number;
  name: string;
  avatar: string;
  title: string;
  image: string;
  viewers: number;
}

interface FloatingHeart {
  id: number;
  left: number;
  color: string;
  size: number;
}

const COLORS = ['#ff4d6d', '#f09433', '#a855f7', '#38bdf8', '#ec4899'];

/** Jonli efir oynasi: video, tomoshabinlar va pastdan uchib chiquvchi yurakchalar. */
export function LiveViewer({ live, onClose }: { live: LiveItem; onClose: () => void }) {
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  const addHeart = useCallback(() => {
    const id = Date.now() + Math.random();
    setHearts((h) => [
      ...h.slice(-24),
      {
        id,
        left: 8 + Math.random() * 84,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 16 + Math.random() * 16,
      },
    ]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 2600);
  }, []);

  useEffect(() => {
    const t = window.setInterval(addHeart, 650);
    return () => window.clearInterval(t);
  }, [addHeart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="live-overlay">
      <div className="live-shell">
        <img className="live-video" src={live.image} alt="" draggable={false} />

        <div className="live-top">
          <span className="live-pill">
            <i /> JONLI
          </span>
          <span className="live-viewers">
            <Eye /> {live.viewers.toLocaleString()}
          </span>
          <button type="button" className="live-close" onClick={onClose} aria-label="Yopish">
            <X />
          </button>
        </div>

        <div className="live-hearts" aria-hidden="true">
          {hearts.map((h) => (
            <Heart
              key={h.id}
              className="live-heart"
              style={{ left: `${h.left}%`, color: h.color, width: h.size, height: h.size }}
              fill="currentColor"
            />
          ))}
        </div>

        <div className="live-host">
          <Avatar user={{ username: live.name, avatar: live.avatar }} size="sm" />
          <div>
            <b>{live.name}</b>
            <span>{live.title}</span>
          </div>
        </div>

        <div className="live-bottom">
          <input placeholder="Izoh yozing..." aria-label="Izoh" />
          <button type="button" className="live-heart-btn" onClick={addHeart} aria-label="Yurakcha yuborish">
            <Heart fill="currentColor" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
