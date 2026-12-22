import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Coins, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCoins } from '../lib/useCoins';
import { AnimatedNumber } from './AnimatedNumber';
import { CoinShop } from './CoinShop';
import '../styles/coins.css';

/** Yuqori menyudagi tanga hisobi - bosilganda do'kon ochiladi. */
export function CoinChip({ compact = false }: { compact?: boolean }) {
  const balance = useCoins();
  const { user } = useAuth();
  const hidden = !!user?.is_admin;
  const [shopOpen, setShopOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`coin-chip${compact ? ' compact' : ''}`}
        onClick={() => setShopOpen(true)}
        title={hidden ? 'Admin balansi maxfiy' : "ZaminCoin do'koni"}
      >
        <span className="coin-icon">
          <Coins />
        </span>
        {hidden ? (
          <span className="coin-hidden">
            <EyeOff /> Maxfiy
          </span>
        ) : (
          <>
            <AnimatedNumber value={balance} />
            {!compact && <span className="coin-label">ZaminCoin</span>}
          </>
        )}
      </button>
      {shopOpen && <CoinShop onClose={() => setShopOpen(false)} />}
    </>
  );
}

interface Burst {
  id: number;
  amount: number;
  negative: boolean;
  x: number;
  y: number;
}

/** "+10" tanga animatsiyalari qatlami. */
export function CoinBurst() {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      const id = Date.now() + Math.random();
      setBursts((b) => [
        ...b,
        {
          id,
          amount: d.amount || 0,
          negative: !!d.negative,
          x: d.x ?? window.innerWidth / 2,
          y: d.y ?? window.innerHeight / 2,
        },
      ]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1100);
    };
    window.addEventListener('iz:coin-burst', on);
    return () => window.removeEventListener('iz:coin-burst', on);
  }, []);

  return createPortal(
    <div className="coin-burst-layer" aria-hidden="true">
      {bursts.map((b) => (
        <span className={`coin-burst${b.negative ? ' negative' : ''}`} key={b.id} style={{ left: b.x, top: b.y }}>
          <Coins /> {b.negative ? '-' : '+'}{b.amount}
        </span>
      ))}
    </div>,
    document.body
  );
}
