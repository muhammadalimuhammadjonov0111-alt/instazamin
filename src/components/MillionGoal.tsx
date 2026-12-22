import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Crown, Lightbulb, TrendingUp } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCoins } from '../lib/useCoins';
import { MILLION_GOAL, isMillionaire, markMillionaire, useMillionaire } from '../lib/useMillionaire';
import type { User } from '../types';
import { WishButton } from './WishTicket';
import '../styles/million.css';

/** 1,000,000 ZaminCoin maqsadi progress bari. */
export function MillionGoal({ compact = false }: { compact?: boolean }) {
  const balance = useCoins();
  const millionaire = useMillionaire();
  const pct = Math.min(100, (balance / MILLION_GOAL) * 100);

  return (
    <div className={`million-goal${compact ? ' compact' : ''}${millionaire ? ' reached' : ''}`}>
      <div className="mg-head">
        <span className="mg-title">
          <Crown /> 1,000,000 ZaminCoin maqsadi
        </span>
        <span className="mg-pct">{pct.toFixed(2)}%</span>
      </div>
      <div className="mg-bar">
        <i style={{ width: `${Math.max(pct, 0.5)}%` }} />
      </div>
      <div className="mg-foot">
        <span>
          {balance.toLocaleString()} / 1,000,000 ZaminCoin
        </span>
        {millionaire ? (
          <span className="mg-done">
            <BadgeCheck /> Zamin Millioner
          </span>
        ) : (
          <span className="mg-hint">
            <TrendingUp /> millionga qarab
          </span>
        )}
      </div>
    </div>
  );
}

/** Balans 1 mln ga yetganda tantanali oynani ko'rsatadi va mukofotni oladi. */
export function MillionaireWatcher() {
  const balance = useCoins();
  const { setUser } = useAuth();
  const [celebrate, setCelebrate] = useState(false);
  const claimed = useRef(false);

  useEffect(() => {
    if (balance < MILLION_GOAL || isMillionaire() || claimed.current) return;
    claimed.current = true;
    markMillionaire();
    setCelebrate(true);
    window.dispatchEvent(new CustomEvent('iz:confetti', { detail: { gold: true } }));
    api<{ user: User }>('/millionaire/claim', { method: 'POST' })
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, [balance, setUser]);

  return celebrate ? <MillionaireModal onClose={() => setCelebrate(false)} /> : null;
}

function MillionaireModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="million-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="million-modal">
        <span className="million-crown">
          <Crown />
        </span>
        <h2>TABRIKLAYMIZ!</h2>
        <p className="million-sub">SIZ ZAMIN MILLIONERSIZ!</p>
        <p className="million-text muted">
          1,000,000 ZaminCoin yig&apos;ib elita maqomiga erishdingiz. Sizga 3 ta ulkan mukofot berildi:
        </p>

        <div className="million-rewards">
          <div className="million-reward">
            <span className="mr-icon blue">
              <BadgeCheck />
            </span>
            <div>
              <b>Ko&apos;k Galochka</b>
              <span>Umrbod tasdiqlangan belgi</span>
            </div>
          </div>
          <div className="million-reward">
            <span className="mr-icon gold">
              <Crown />
            </span>
            <div>
              <b>PREMIUM maqomi</b>
              <span>Oltin toj + barcha ramka va chat ranglari bepul</span>
            </div>
          </div>
          <div className="million-reward">
            <span className="mr-icon purple">
              <Lightbulb />
            </span>
            <div>
              <b>1 ta shaxsiy g&apos;oya buyurtmasi</b>
              <span>Saytga yangi funksiya buyurtma qilish huquqi</span>
            </div>
          </div>
        </div>

        <div className="million-actions">
          <WishButton className="btn-primary" label="G'oyani buyurtma qilish" />
          <button type="button" className="btn-outline" onClick={onClose}>
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
