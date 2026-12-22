import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Bomb, Coins, Gamepad2, Gem, RotateCcw, Timer, Trophy, X } from 'lucide-react';
import { addCoins, removeCoins } from '../lib/useCoins';
import { Modal } from './Modal';
import '../styles/arcade.css';

type ItemType = 'coin' | 'gem' | 'bomb';

interface FallItem {
  id: number;
  x: number;
  type: ItemType;
  duration: number;
}

const GAME_SECONDS = 15;

/** 15 soniyalik mini-o'yin: tanga va olmoslarni tuting, bombalardan qoching. */
export function ArcadeGame({ onClose }: { onClose: () => void }) {
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(GAME_SECONDS);
  const [score, setScore] = useState(0);
  const [caught, setCaught] = useState({ coin: 0, gem: 0, bomb: 0 });
  const [items, setItems] = useState<FallItem[]>([]);
  const [shake, setShake] = useState(false);
  const nextId = useRef(1);

  useEffect(() => {
    if (!playing) return;
    const spawn = window.setInterval(() => {
      const r = Math.random();
      const type: ItemType = r < 0.55 ? 'coin' : r < 0.82 ? 'gem' : 'bomb';
      setItems((list) => [
        ...list.slice(-16),
        {
          id: nextId.current++,
          x: 6 + Math.random() * 80,
          type,
          duration: 2.2 + Math.random() * 1.8,
        },
      ]);
    }, 420);
    return () => window.clearInterval(spawn);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setTime((s) => {
        if (s <= 1) {
          setPlaying(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [playing]);

  const catchItem = (item: FallItem, e: PointerEvent<HTMLButtonElement>) => {
    setItems((list) => list.filter((i) => i.id !== item.id));
    const origin = { x: e.clientX, y: e.clientY };
    if (item.type === 'bomb') {
      setShake(true);
      window.setTimeout(() => setShake(false), 360);
      setScore((s) => Math.max(0, s - 2));
      setCaught((c) => ({ ...c, bomb: c.bomb + 1 }));
      removeCoins(2, origin);
    } else {
      const value = item.type === 'coin' ? 1 : 2;
      setScore((s) => s + value);
      setCaught((c) => ({ ...c, [item.type]: c[item.type] + 1 }));
      addCoins(value, origin);
    }
  };

  const restart = () => {
    setItems([]);
    setScore(0);
    setCaught({ coin: 0, gem: 0, bomb: 0 });
    setTime(GAME_SECONDS);
    setShake(false);
    setPlaying(true);
  };

  return (
    <Modal onClose={onClose} className="arcade-modal">
      <div className="arcade-head">
        <span className="arcade-title">
          <Gamepad2 /> ZaminCoin tutish
        </span>
        <span className="arcade-timer">
          <Timer /> {time}s
        </span>
        <span className="arcade-score">
          <Coins /> {score}
        </span>
        <button type="button" className="arcade-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      <div className={`arcade-stage${shake ? ' shake' : ''}`}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`fall-item ${item.type}`}
            style={{ left: `${item.x}%`, animationDuration: `${item.duration}s` }}
            onPointerDown={(e) => catchItem(item, e)}
            onAnimationEnd={() => setItems((list) => list.filter((i) => i.id !== item.id))}
            aria-label={item.type}
          >
            {item.type === 'coin' ? <Coins /> : item.type === 'gem' ? <Gem /> : <Bomb />}
          </button>
        ))}

        {!playing && (
          <div className="arcade-result">
            <span className="arcade-trophy">
              <Trophy />
            </span>
            <b>{score} tanga yutdingiz!</b>
            <p className="muted small">
              {caught.coin} tanga · {caught.gem} olmos · {caught.bomb} bomba
            </p>
            <div className="arcade-result-actions">
              <button type="button" className="btn-primary" onClick={restart}>
                <RotateCcw /> Yana o&apos;ynash
              </button>
              <button type="button" className="btn-outline" onClick={onClose}>
                Yopish
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="arcade-hint muted small">Tushayotgan tanga va olmoslarni bosing, bombalardan qoching.</p>
    </Modal>
  );
}
