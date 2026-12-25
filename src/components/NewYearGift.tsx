import { useEffect, useState } from 'react';
import { Crown, Gift } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { addCoins } from '../lib/useCoins';
import '../styles/new-year.css';

const KEY = 'instazamin_ny2027';
const EVENT = 'iz:ny-gift';

/** Yangi Yil 2027 sovg'a kartochkasi: +200 tanga va maxsus nishon. */
export function NewYearGift({ compact = false }: { compact?: boolean }) {
  const [claimed, setClaimed] = useState(() => localStorage.getItem(KEY) === '1');
  const { showToast } = useToast();

  useEffect(() => {
    const sync = () => setClaimed(localStorage.getItem(KEY) === '1');
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const claim = () => {
    if (claimed) return;
    localStorage.setItem(KEY, '1');
    setClaimed(true);
    window.dispatchEvent(new Event(EVENT));
    addCoins(2027);
    window.dispatchEvent(new CustomEvent('iz:confetti', { detail: { fireworks: true } }));
    showToast("Yangi Yil sovg'asi: +2027 ZaminCoin va '2027 VIP' nishoni!", 'success');
  };

  if (compact) {
    return (
      <button type="button" className={`ny-gift ny-gift-compact${claimed ? ' claimed' : ''}`} onClick={claim}>
        <Gift />
        {claimed ? '2027 VIP olindi' : "2027 Sovg'asini Ochish (+2027)"}
      </button>
    );
  }

  return (
    <button type="button" className={`ny-gift${claimed ? ' claimed' : ''}`} onClick={claim}>
      <span className="ny-gift-icon">
        <Crown size={20} color="#fbbf24" />
      </span>
      <span className="ny-gift-text">
        <b>{claimed ? '2027 VIP nishoni' : "Yangi Yil 2027 Sovg'asi"}</b>
        <span>{claimed ? 'Tabriklaymiz! Sovg’a olindi' : 'Bosing: +200 ZaminCoin va maxsus nishon'}</span>
      </span>
      <span className="ny-gift-badge">2027</span>
    </button>
  );
}
