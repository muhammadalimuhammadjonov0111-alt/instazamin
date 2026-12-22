import { useEffect, useRef, useState } from 'react';
import { Coins, Gift } from 'lucide-react';
import { DAILY_REWARDS, claimDaily, useDailyBonus } from '../lib/useDailyBonus';
import '../styles/daily-bonus.css';

/** Har kuni ortib boruvchi ZaminCoin sovg'asi oynasi. */
export function DailyBonus() {
  const day = useDailyBonus();
  const [reward, setReward] = useState(0);
  const [claimedDay, setClaimedDay] = useState(0);
  const [open, setOpen] = useState(false);
  const claimed = useRef(false);

  useEffect(() => {
    if (day > 0 && !claimed.current) {
      claimed.current = true;
      setClaimedDay(day);
      setReward(claimDaily());
      setOpen(true);
    }
  }, [day]);

  if (!open) return null;

  return (
    <div
      className="daily-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="daily-modal">
        <span className="daily-gift">
          <Gift />
        </span>
        <h2>Kunlik sovg&apos;a!</h2>
        <p className="daily-streak">
          Seriya: <b>{claimedDay}-kun</b>
        </p>

        <div className="daily-week">
          {DAILY_REWARDS.map((amount, i) => (
            <div
              key={i}
              className={`daily-day${i + 1 === claimedDay ? ' active' : ''}${i + 1 < claimedDay ? ' done' : ''}`}
            >
              <span>{i + 1}</span>
              <Coins />
              <b>{amount}</b>
            </div>
          ))}
        </div>

        <p className="daily-sum">
          <Coins /> +{reward.toLocaleString()} ZaminCoin qo&apos;shildi!
        </p>
        <button type="button" className="btn-primary" onClick={() => setOpen(false)}>
          Yaxshi, davom etamiz
        </button>
        <p className="muted small">Har kuni kirsangiz mukofot oshadi. 7 kundan keyin yana takrorlanadi.</p>
      </div>
    </div>
  );
}
