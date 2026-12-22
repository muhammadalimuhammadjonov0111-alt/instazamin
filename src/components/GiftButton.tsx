import { useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Coins, Crown, Flame, Gem, Gift, Heart, Rocket, Trophy, type LucideIcon } from 'lucide-react';
import { spendCoins } from '../lib/useCoins';
import { useToast } from '../context/ToastContext';
import '../styles/gift.css';

export interface GiftDef {
  key: string;
  label: string;
  Icon: LucideIcon;
  price: number;
  tone: string;
}

export const GIFTS: GiftDef[] = [
  { key: 'heart', label: 'Yurakcha', Icon: Heart, price: 10, tone: '#ff4d6d' },
  { key: 'gem', label: 'Olmos', Icon: Gem, price: 20, tone: '#38bdf8' },
  { key: 'flame', label: 'Olov', Icon: Flame, price: 35, tone: '#fb923c' },
  { key: 'crown', label: 'Toj', Icon: Crown, price: 50, tone: '#f5b301' },
  { key: 'trophy', label: 'Kubok', Icon: Trophy, price: 80, tone: '#eab308' },
  { key: 'rocket', label: 'Raketa', Icon: Rocket, price: 100, tone: '#a855f7' },
];

const MENU_W = 294;
const MENU_H = 196;

interface GiftButtonProps {
  className?: string;
  /** Berilsa, portlash animatsiyasi ota-komponentda ko'rsatiladi (masalan post ichida). */
  onSend?: (gift: GiftDef) => void;
}

/** Virtual sovg'a yuborish: 6 ta sovg'a, glassmorphism menyu va katta animatsiya. */
export function GiftButton({ className = 'icon-btn', onSend }: GiftButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ left: 0, top: 0 });
  const [burst, setBurst] = useState<GiftDef | null>(null);
  const { showToast } = useToast();

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.min(
      window.innerWidth - MENU_W - 12,
      Math.max(12, rect.left + rect.width / 2 - MENU_W / 2)
    );
    const top = rect.top - MENU_H - 10 < 12 ? rect.bottom + 10 : rect.top - MENU_H - 10;
    setMenuPos({ left, top });
    setOpen(true);
  };

  const send = (gift: GiftDef) => {
    if (!spendCoins(gift.price)) {
      showToast("Tanga yetarli emas! Omad g'ildiragini aylantiring", 'error');
      return;
    }
    setOpen(false);
    showToast(`${gift.label} yuborildi!`, 'success');
    if (onSend) {
      onSend(gift);
      return;
    }
    setBurst(gift);
    window.setTimeout(() => setBurst(null), 2100);
  };

  const BurstIcon = burst?.Icon;

  return (
    <span className="gift-wrap">
      <button ref={btnRef} type="button" className={className} title="Sovg'a yuborish" onClick={toggle}>
        <Gift />
      </button>

      {open &&
        createPortal(
          <>
            <span className="gift-backdrop" onClick={() => setOpen(false)} />
            <div
              className="gift-menu"
              style={{ left: menuPos.left, top: menuPos.top }}
              role="menu"
              aria-label="Sovg'a tanlash"
            >
              <div className="gift-menu-head">
                <Gift /> Sovg&apos;a yuborish
              </div>
              <div className="gift-grid">
                {GIFTS.map((g) => {
                  const Icon = g.Icon;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      className="gift-tile"
                      title={`${g.label} · ${g.price} tanga`}
                      onClick={() => send(g)}
                    >
                      <span
                        className="gift-tile-icon"
                        style={{
                          color: g.tone,
                          background: `color-mix(in srgb, ${g.tone} 16%, var(--card))`,
                        }}
                      >
                        <Icon />
                      </span>
                      <b>{g.label}</b>
                      <span className="gift-tile-price">
                        <Coins /> {g.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>,
          document.body
        )}

      {burst &&
        BurstIcon &&
        createPortal(
          <span className="gift-burst" aria-hidden="true">
            <span className="gift-burst-icon" style={{ color: burst.tone }}>
              <BurstIcon />
            </span>
            <b>{burst.label} yuborildi!</b>
            {Array.from({ length: 8 }, (_, i) => (
              <i
                key={i}
                className="gift-spark"
                style={{ '--i': i, background: burst.tone } as CSSProperties}
              />
            ))}
          </span>,
          document.body
        )}
    </span>
  );
}
