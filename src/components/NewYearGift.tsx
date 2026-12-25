import { useEffect, useState } from 'react';
import { Crown, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useToast } from '../context/ToastContext';
import { addCoins } from '../lib/useCoins';
import '../styles/new-year.css';

const KEY = 'instazamin_ny2027';
const EVENT = 'iz:ny-gift';

const PERKS = [
  "Profil yonida oltin toj va 2027 VIP nishoni",
  "Maxsus oltin ramka va hashamatli ko'rinish",
  "Kunlik Super sandiqdan +300 ZaminCoin bonus",
  "Boshqa foydalanuvchilar orasida ajralib turish",
  "Kelajakdagi VIP imkoniyatlarga erta kirish",
];

/** 2027 VIP nishoni kartochkasi + imtiyozlar modali. */
export function NewYearGift({ compact = false }: { compact?: boolean }) {
  const [claimed, setClaimed] = useState(() => localStorage.getItem(KEY) === '1');
  const [open, setOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const sync = () => setClaimed(localStorage.getItem(KEY) === '1');
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const activate = () => {
    if (!claimed) {
      localStorage.setItem(KEY, '1');
      setClaimed(true);
      window.dispatchEvent(new Event(EVENT));
      addCoins(2027);
      window.dispatchEvent(new CustomEvent('iz:confetti', { detail: { fireworks: true } }));
      showToast("Tabriklaymiz! 2027 VIP nishoni faollashtirildi (+2027 ZaminCoin)", 'success');
    }
    setOpen(true);
  };

  if (compact) {
    return (
      <button type="button" className={`ny-gift ny-gift-compact${claimed ? ' claimed' : ''}`} onClick={activate}>
        <Crown size={16} />
        {claimed ? '2027 VIP faol' : "2027 VIP ni olish"}
      </button>
    );
  }

  return (
    <>
      <button type="button" className={`ny-gift${claimed ? ' claimed' : ''}`} onClick={activate}>
        <span className="ny-gift-icon">
          <Crown size={22} color="#fbbf24" />
        </span>
        <span className="ny-gift-text">
          <b>2027 VIP Nishoni</b>
          <span>{claimed ? 'Tabriklaymiz! Oltin VIP maqomi faol' : "Bosing va 2027 VIP imtiyozlarini oching"}</span>
        </span>
        <span className="ny-gift-badge">2027</span>
      </button>

      {open &&
        createPortal(
          <div className="vip-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
            <div className="vip-modal" onMouseDown={(e) => e.stopPropagation()}>
              <div className="vip-modal-head">
                <span className="vip-modal-title"><Crown size={18} color="#fbbf24" /> 2027 VIP Imtiyozlari</span>
                <button type="button" className="vip-modal-close" onClick={() => setOpen(false)} aria-label="Yopish"><X size={18} /></button>
              </div>
              <div className="vip-modal-body">
                <div className="vip-hero">
                  <div className="vip-hero-icon"><Crown size={34} color="#fbbf24" /></div>
                  <div>
                    <b className="vip-hero-title">Oltin VIP maqomi {claimed ? 'faol' : 'tayyor'}</b>
                    <p className="vip-hero-sub">InstaZamin 2027 — sizning maxsus nishoningiz.</p>
                  </div>
                  <span className="vip-hero-badge">2027</span>
                </div>
                <ul className="vip-perks">
                  {PERKS.map((p) => (
                    <li key={p}><Sparkles size={14} color="#fbbf24" /> {p}</li>
                  ))}
                </ul>
                <button type="button" className="vip-activate-btn" onClick={activate}>
                  {claimed ? 'VIP faol — profilga qaytish' : "VIP ni faollashtirish (+2027 ZaminCoin)"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
