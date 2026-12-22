import { useState } from 'react';
import { Coins, RotateCw, Sparkles, Ticket, X } from 'lucide-react';
import { addCoins } from '../lib/useCoins';
import { consumeBooster, useMarket } from '../lib/useMarket';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import '../styles/lucky-wheel.css';

const PRIZES = [10, 25, 50, 15, 100, 20, 40, 30];

/** Omad g'ildiragi: chipta bilan tanga yutish. */
export function LuckyWheelModal({ onClose }: { onClose: () => void }) {
  const { boosters } = useMarket();
  const { showToast } = useToast();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [prize, setPrize] = useState<number | null>(null);

  const spin = () => {
    if (spinning) return;
    if (boosters.wheelTickets < 1) {
      showToast('Avval chipta sotib oling (Market → Kuchaytirgichlar)', 'error');
      return;
    }
    if (!consumeBooster('wheel')) return;
    setSpinning(true);
    setPrize(null);
    const idx = Math.floor(Math.random() * PRIZES.length);
    const base = rotation + 5 * 360;
    const desired = (360 - (idx * 45 + 22.5)) % 360;
    let delta = desired - (base % 360);
    if (delta < 0) delta += 360;
    setRotation(base + delta);
    window.setTimeout(() => {
      setSpinning(false);
      setPrize(PRIZES[idx]);
      addCoins(PRIZES[idx]);
      showToast(`Omad! +${PRIZES[idx]} tanga`, 'success');
    }, 3300);
  };

  return (
    <Modal onClose={onClose} className="lucky-modal">
      <header className="lucky-head">
        <span className="lucky-title">
          <Sparkles /> Omad G&apos;ildiragi
        </span>
        <span className="lucky-tickets">
          <Ticket /> {boosters.wheelTickets}
        </span>
        <button type="button" className="lucky-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </header>

      <div className="lucky-wrap">
        <span className="lucky-pointer" />
        <div className="lucky-wheel" style={{ transform: `rotate(${rotation}deg)` }}>
          <span className="lucky-face" />
          <span className="lucky-hub">
            <Coins />
          </span>
        </div>
      </div>

      {prize !== null && <p className="lucky-prize">+{prize} tanga!</p>}

      <button type="button" className="btn-primary lucky-btn" onClick={spin} disabled={spinning}>
        <RotateCw /> {spinning ? 'Aylanmoqda...' : 'Aylantirish'}
      </button>
      <p className="muted small lucky-hint">Chiptani Market → Kuchaytirgichlar bo&apos;limida sotib oling.</p>
    </Modal>
  );
}
