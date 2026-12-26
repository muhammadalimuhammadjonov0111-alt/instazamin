import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  Crown,
  CreditCard,
  Gem,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../lib/useLanguage';
import {
  SERVICE_LABELS,
  VIP_PLANS,
  fetchPaymentRequests,
  fetchVipProfile,
  formatUzs,
  type PaymentRequest,
  type VipProfile,
} from '../lib/monetization';
import { ComingSoonModal } from './ComingSoonModal';
import '../styles/vip-store.css';

const PLAN_ICONS = { BadgeCheck, Crown, BriefcaseBusiness, Gem } as const;

function planIcon(key: string) {
  if (key === 'verified') return BadgeCheck;
  if (key === 'vip') return Crown;
  return Gem;
}

function planTone(key: string) {
  if (key === 'verified') return 'sapphire';
  if (key === 'vip') return 'gold';
  return 'emerald';
}

function cleanFeature(text: string) {
  return text
    .replace(/\s*\((BadgeCheck|Crown|Gem|BriefcaseBusiness)\)\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

interface VipStoreProps {
  onClose?: () => void;
}

/** VIP Obuna & Verified Nishon — 2027 Royal Luxury 3D Glass & 24K Gold. */
export function VipStore({ onClose }: VipStoreProps) {
  const { user } = useAuth();
  const { t } = useLang();
  const [profile, setProfile] = useState<VipProfile | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [comingSoonOpen, setComingSoonOpen] = useState(false);
  const username = user?.username || '';

  const load = useCallback(async () => {
    if (!username) return;
    const [p, r] = await Promise.all([
      fetchVipProfile(username).catch(() => null),
      fetchPaymentRequests(username).catch(() => [] as PaymentRequest[]),
    ]);
    setProfile(p);
    setRequests(r);
  }, [username]);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener('iz:monetization-changed', sync);
    return () => window.removeEventListener('iz:monetization-changed', sync);
  }, [load]);

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const vipActive = Boolean(profile?.vip_until && Date.parse(profile.vip_until) > Date.now());
  const verifiedActive = Boolean(profile?.is_verified);

  const body = (
    <div className={`vip-store${onClose ? ' vip-store-modal' : ''}`}>
      <header className="vip-store-hero">
        <div className="vip-store-hero-icon" aria-hidden="true">
          <span className="vip-store-hero-icon-glow" />
          <Crown size={30} />
        </div>
        <div className="vip-store-hero-text">
          <span className="vip-store-eyebrow">
            <Sparkles size={13} /> 2027 Royal Luxury
          </span>
          <h1>{t('vip.title', 'VIP Obuna & Verified Nishon')}</h1>
          <p>{t('vip.subtitle', 'Rasmiy tasdiqlash nishoni, oltin VIP maqomi va biznes imtiyozlari')}</p>
        </div>
        {onClose && (
          <button type="button" className="vip-store-close" onClick={onClose} aria-label="Yopish">
            <X size={18} />
          </button>
        )}
      </header>

      <div className="vip-status-bar">
        <span className={`vip-status-chip glass${verifiedActive ? ' on verified' : ''}`}>
          <span className="vip-status-chip-icon"><BadgeCheck size={15} /></span>
          <span className="vip-status-chip-label">{t('vip.verified', 'Verified')}</span>
          <b>{verifiedActive ? 'Faol' : 'Faol emas'}</b>
        </span>
        <span className={`vip-status-chip glass${vipActive ? ' on vip' : ''}`}>
          <span className="vip-status-chip-icon"><Crown size={15} /></span>
          <span className="vip-status-chip-label">{t('vip.vip', 'VIP')}</span>
          <b>
            {vipActive && profile?.vip_until
              ? `${new Date(profile.vip_until).toLocaleDateString('uz-UZ')} gacha`
              : 'Faol emas'}
          </b>
        </span>
      </div>

      <div className="vip-plans">
        {VIP_PLANS.map((plan) => {
          const Icon = planIcon(plan.key);
          const tone = planTone(plan.key);
          return (
            <article
              key={plan.key}
              className={`vip-plan tone-${tone}${plan.featured ? ' featured' : ''}`}
            >
              <div className="vip-plan-glow" aria-hidden="true" />
              <div className="vip-plan-top">
                <span className={`vip-plan-icon ${tone}`}>
                  <Icon size={24} />
                </span>
                <span className="vip-plan-badge">{plan.badge}</span>
              </div>
              <h2>{plan.name}</h2>
              <div className="vip-plan-price">
                <b>{plan.price.toLocaleString('uz-UZ')}</b>
                <span> so‘m {plan.period}</span>
              </div>
              <ul className="vip-plan-features">
                {plan.features.map((f) => (
                  <li key={f}>
                    <Check size={15} />
                    <span>{cleanFeature(f)}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`vip-plan-btn ${tone}${plan.featured ? ' gold' : ''}`}
                onClick={() => setComingSoonOpen(true)}
              >
                {plan.key === 'vip' ? <Crown size={16} /> : <CreditCard size={16} />}
                <span>{t('vip.choose', 'Tanlash va to‘lash')}</span>
              </button>
            </article>
          );
        })}
      </div>

      <section className="vip-store-info">
        <ShieldCheck size={20} className="vip-store-info-icon" />
        <div>
          <b>{t('vip.honest', 'Halol va shaffof to‘lov')}</b>
          <p>
            To‘lov cheki yuborilgandan so‘ng Admin 5–15 daqiqa ichida tekshirib tasdiqlaydi va profilingizda VIP /
            Verified maqomi avtomatik yonadi.
          </p>
        </div>
      </section>

      {requests.length > 0 && (
        <section className="vip-requests">
          <h3>{t('vip.my_requests', 'Mening to‘lov so‘rovlarim')}</h3>
          <div className="vip-request-list">
            {requests.slice(0, 8).map((r) => (
              <div className="vip-request" key={r.id}>
                <div>
                  <b>{SERVICE_LABELS[r.service_type] || r.service_type}</b>
                  <span className="muted small">{new Date(r.created_at).toLocaleString('uz-UZ')}</span>
                </div>
                <div className="vip-request-right">
                  <b>{formatUzs(r.amount_uzs)}</b>
                  <span className={`vip-req-status ${r.status}`}>
                    {r.status === 'approved' ? 'Tasdiqlangan' : r.status === 'rejected' ? 'Rad etilgan' : 'Kutilmoqda'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  const comingSoonModal = comingSoonOpen ? (
    <ComingSoonModal onClose={() => setComingSoonOpen(false)} />
  ) : null;

  if (onClose) {
    return createPortal(
      <div
        className="vip-store-overlay"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {body}
        {comingSoonModal}
      </div>,
      document.body
    );
  }

  return (
    <>
      {body}
      {comingSoonModal}
    </>
  );
}
