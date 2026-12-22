import { useState, type CSSProperties } from 'react';
import {
  BadgeCheck,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Rocket,
  RotateCw,
  Store,
  Ticket,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { addCoins, useCoins } from '../lib/useCoins';
import { FRAMES, buyFrame, equipFrame, grantFrame, useFrames } from '../lib/useFrames';
import {
  BOOSTERS,
  CHAT_THEMES,
  MARKET_BADGES,
  buyBadge,
  buyBooster,
  buyTheme,
  consumeBooster,
  grantBadge,
  grantTheme,
  equipBadge,
  equipTheme,
  useMarket,
} from '../lib/useMarket';
import { AnimatedNumber } from './AnimatedNumber';
import { Avatar } from './Avatar';
import { FrameRing } from './FrameRing';
import { Modal } from './Modal';
import { MillionGoal } from './MillionGoal';
import { useMillionaire } from '../lib/useMillionaire';
import '../styles/coin-shop.css';

type Tab = 'frames' | 'badges' | 'chat' | 'boost';

const TABS: { key: Tab; label: string; Icon: LucideIcon }[] = [
  { key: 'frames', label: 'Ramkalar', Icon: ImageIcon },
  { key: 'badges', label: 'Nishonlar', Icon: BadgeCheck },
  { key: 'chat', label: 'Chat Ranglari', Icon: MessageSquare },
  { key: 'boost', label: 'Kuchaytirgichlar', Icon: Zap },
];

const BADGE_ICONS: Record<string, LucideIcon> = { vip: Crown, legend: Flame, diamond: Gem, rocket: Rocket };
const WHEEL_PRIZES = [5, 10, 25, 5, 100, 10, 25, 5];

/** InstaZamin Market: ramkalar, nishonlar, chat ranglari va kuchaytirgichlar. */
export function CoinShop({ onClose }: { onClose: () => void }) {
  const balance = useCoins();
  const { owned: ownedFrames, equipped } = useFrames();
  const { ownedBadges, badge, ownedThemes, theme, boosters } = useMarket();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('frames');
  const millionaire = useMillionaire();
  const freeAccess = millionaire || !!user?.is_admin;
  const [busy, setBusy] = useState<string | null>(null);
  const [wheelRot, setWheelRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wheelPrize, setWheelPrize] = useState<number | null>(null);

  const me = user ?? { username: 'me', avatar: '' };
  const doubleActive = boosters.doubleUntil > Date.now();

  const handleFrame = (key: string) => {
    setBusy(key);
    window.setTimeout(() => {
      if (ownedFrames.includes(key)) {
        const off = equipped === key;
        equipFrame(off ? '' : key);
        showToast(off ? 'Ramka olib tashlandi' : 'Ramka taqildi', 'success');
      } else if (freeAccess) {
        grantFrame(key);
        showToast('Bepul taqildi!', 'success');
      } else {
        const ok = buyFrame(key);
        showToast(ok ? 'Ramka sotib olindi va taqildi' : 'Tangalar yetarli emas', ok ? 'success' : 'error');
      }
      setBusy(null);
    }, 240);
  };

  const handleBadge = (key: string) => {
    setBusy(key);
    window.setTimeout(() => {
      if (ownedBadges.includes(key)) {
        const off = badge === key;
        equipBadge(off ? '' : key);
        showToast(off ? 'Nishon olib tashlandi' : 'Nishon taqildi', 'success');
      } else if (freeAccess) {
        grantBadge(key);
        showToast('Bepul taqildi!', 'success');
      } else {
        const ok = buyBadge(key);
        showToast(ok ? 'Nishon sotib olindi!' : 'Tangalar yetarli emas', ok ? 'success' : 'error');
      }
      setBusy(null);
    }, 240);
  };

  const handleTheme = (key: string) => {
    setBusy(key);
    window.setTimeout(() => {
      if (ownedThemes.includes(key)) {
        const off = theme === key;
        equipTheme(off ? '' : key);
        showToast(off ? "Chat rangi olib tashlandi" : 'Chat rangi taqildi', 'success');
      } else if (freeAccess) {
        grantTheme(key);
        showToast('Bepul taqildi!', 'success');
      } else {
        const ok = buyTheme(key);
        showToast(ok ? 'Chat rangi sotib olindi!' : 'Tangalar yetarli emas', ok ? 'success' : 'error');
      }
      setBusy(null);
    }, 240);
  };

  const spin = () => {
    if (spinning) return;
    if (boosters.wheelTickets < 1) {
      showToast('Avval Omad G\'ildiragi chiptasini sotib oling', 'error');
      return;
    }
    if (!consumeBooster('wheel')) return;
    setSpinning(true);
    setWheelPrize(null);
    const idx = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const base = wheelRot + 5 * 360;
    const desired = (360 - (idx * 45 + 22.5)) % 360;
    let delta = desired - (base % 360);
    if (delta < 0) delta += 360;
    setWheelRot(base + delta);
    window.setTimeout(() => {
      setSpinning(false);
      setWheelPrize(WHEEL_PRIZES[idx]);
      addCoins(WHEEL_PRIZES[idx]);
      showToast(`Omad! +${WHEEL_PRIZES[idx]} tanga`, 'success');
    }, 3300);
  };

  const handleBooster = (key: 'top' | 'double' | 'wheel') => {
    if (key === 'top' && boosters.topTicket > 0) {
      if (!consumeBooster('top')) return;
      api('/posts/boost-latest', { method: 'POST' })
        .then(() => showToast("Postingiz TOP'ga chiqarildi!", 'success'))
        .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik', 'error'));
      return;
    }
    if (key === 'wheel' && boosters.wheelTickets > 0) {
      spin();
      return;
    }
    const ok = buyBooster(key);
    showToast(ok ? 'Kuchaytirgich sotib olindi!' : 'Tangalar yetarli emas', ok ? 'success' : 'error');
  };

  return (
    <Modal onClose={onClose} className="coin-shop market-modal">
      <div className="shop-head">
        <span className="shop-icon">
          <Store />
        </span>
        <div className="shop-head-text">
          <h3>InstaZamin Market</h3>
          <p className="muted small">ZaminCoin bilan sotib oling</p>
        </div>
        <span className="shop-balance">
          <Coins /> <AnimatedNumber value={balance} />
        </span>
        <button type="button" className="shop-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      <div className="market-million">
        <MillionGoal compact />
      </div>

      <div className="market-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`market-tab${tab === t.key ? ' active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <t.Icon />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="market-body">
        {tab === 'frames' && (
          <div className="shop-grid">
            {FRAMES.map((f) => {
              const isOwned = ownedFrames.includes(f.key);
              const isEquipped = equipped === f.key;
              return (
                <div className={`shop-card${isEquipped ? ' equipped' : ''}`} key={f.key}>
                  <FrameRing frame={f.key}>
                    <Avatar user={me} size="lg" />
                  </FrameRing>
                  <b>{f.label}</b>
                  <span className="shop-price">
                    {isOwned ? (
                      'Sizda bor'
                    ) : (
                      <>
                        <Coins /> {f.price}
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    className={`shop-btn${isEquipped ? ' equipped' : ''}`}
                    disabled={busy === f.key}
                    onClick={() => handleFrame(f.key)}
                  >
                    {isEquipped ? (
                      <>
                        <Check /> Taqilgan
                      </>
                    ) : isOwned ? (
                      'Taqish'
                    ) : (
                      <>
                        <Lock /> Sotib olish
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'badges' && (
          <div className="shop-grid market-grid-2">
            {MARKET_BADGES.map((b) => {
              const Icon = BADGE_ICONS[b.key] ?? Crown;
              const isOwned = ownedBadges.includes(b.key);
              const isEquipped = badge === b.key;
              return (
                <div className={`shop-card market-card${isEquipped ? ' equipped' : ''}`} key={b.key}>
                  <span className={`market-badge mb-${b.key} market-badge-lg`} style={{ '--tone': b.tone } as CSSProperties}>
                    <Icon /> {b.label}
                  </span>
                  <span className="shop-price">
                    {isOwned ? (
                      'Sizda bor'
                    ) : (
                      <>
                        <Coins /> {b.price}
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    className={`shop-btn${isEquipped ? ' equipped' : ''}`}
                    disabled={busy === b.key}
                    onClick={() => handleBadge(b.key)}
                  >
                    {isEquipped ? (
                      <>
                        <Check /> Taqilgan
                      </>
                    ) : isOwned ? (
                      'Taqish'
                    ) : (
                      <>
                        <Lock /> Sotib olish
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'chat' && (
          <div className="shop-grid market-grid-2">
            {CHAT_THEMES.map((t) => {
              const isOwned = ownedThemes.includes(t.key);
              const isEquipped = theme === t.key;
              return (
                <div className={`shop-card market-card${isEquipped ? ' equipped' : ''}`} key={t.key}>
                  <div className="chat-preview">
                    <span className="chat-preview-theirs">Salom! Qalaysan?</span>
                    <span className="chat-preview-mine" style={{ background: t.gradient }}>
                      Yaxshi, rahmat!
                    </span>
                  </div>
                  <b>{t.label}</b>
                  <span className="shop-price">
                    {isOwned ? (
                      'Sizda bor'
                    ) : (
                      <>
                        <Coins /> {t.price}
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    className={`shop-btn${isEquipped ? ' equipped' : ''}`}
                    disabled={busy === t.key}
                    onClick={() => handleTheme(t.key)}
                  >
                    {isEquipped ? (
                      <>
                        <Check /> Taqilgan
                      </>
                    ) : isOwned ? (
                      'Taqish'
                    ) : (
                      <>
                        <Lock /> Sotib olish
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'boost' && (
          <>
            <div className="boost-list">
              {BOOSTERS.map((b) => {
                const count =
                  b.key === 'top' ? boosters.topTicket : b.key === 'wheel' ? boosters.wheelTickets : 0;
                const active = b.key === 'double' && doubleActive;
                const Icon = b.key === 'top' ? Ticket : b.key === 'double' ? Zap : RotateCw;
                return (
                  <div className="boost-item" key={b.key}>
                    <span className={`boost-icon boost-${b.key}`}>
                      <Icon />
                    </span>
                    <div className="boost-info">
                      <b>{b.label}</b>
                      <span className="muted small">{b.desc}</span>
                      {active && (
                        <span className="boost-active">
                          Faol · {Math.max(1, Math.ceil((boosters.doubleUntil - Date.now()) / 3600000))} soat qoldi
                        </span>
                      )}
                      {count > 0 && <span className="boost-count">{count} ta chipta bor</span>}
                    </div>
                    <button type="button" className="boost-btn" onClick={() => handleBooster(b.key)}>
                      {b.key === 'top' && count > 0
                        ? 'Ishlatish'
                        : b.key === 'wheel' && count > 0
                          ? 'Aylantirish'
                          : (
                            <>
                              <Coins /> {b.price}
                            </>
                          )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="wheel-card">
              <div className="wheel-side">
                <b>Omad G&apos;ildiragi</b>
                <p className="muted small">
                  Chipta bilan omadingizni sinang - 10 dan 100 tangagacha yutish mumkin.
                </p>
                <button type="button" className="btn-primary" disabled={spinning} onClick={spin}>
                  <RotateCw /> {boosters.wheelTickets > 0 ? 'Aylantirish' : 'Chipta kerak'}
                </button>
                {wheelPrize !== null && <span className="wheel-prize">+{wheelPrize} tanga!</span>}
              </div>
              <div className="wheel-wrap">
                <span className="wheel-pointer" />
                <div className="wheel" style={{ transform: `rotate(${wheelRot}deg)` }}>
                  <span className="wheel-face" />
                  <span className="wheel-hub">
                    <Coins />
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
