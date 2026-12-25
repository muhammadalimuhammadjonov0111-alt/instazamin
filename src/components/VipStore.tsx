import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  Crown,
  CreditCard,
  ExternalLink,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PLAN_BY_SERVICE,
  VIP_PLANS,
  createPaymentRequest,
  fetchPaymentRequests,
  fetchVipProfile,
  formatUzs,
  type PaymentRequest,
  type ServiceType,
  type VipProfile,
} from '../lib/monetization';
import '../styles/vip-store.css';

const PLAN_ICONS = { BadgeCheck, Crown, BriefcaseBusiness };
const PAYMENT_TELEGRAM = 'https://t.me/muhammadalitel';

interface VipStoreProps {
  onClose?: () => void;
}

/** VIP Obuna & Verified Nishon — 3 ta halol tarif va Supabase to'lov so'rovi. */
export function VipStore({ onClose }: VipStoreProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<VipProfile | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selected, setSelected] = useState<(typeof VIP_PLANS)[number] | null>(null);
  const [method, setMethod] = useState<'card' | 'telegram'>('card');
  const [cardInfo, setCardInfo] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [busy, setBusy] = useState(false);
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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !username) return;
    if (method === 'card' && !cardInfo.trim()) {
      showToast('Admin karta raqami yoki oxirgi 4 xonasini kiriting');
      return;
    }
    setBusy(true);
    try {
      const note = [
        method === 'card' ? `Karta: ${cardInfo.trim()}` : 'Telegram @muhammadalitel orqali chek',
        receiptNote.trim() ? `Izoh: ${receiptNote.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      await createPaymentRequest({
        username,
        service_type: selected.key as ServiceType,
        amount_uzs: selected.price,
        receipt_note: note,
      });
      showToast("To'lov so'rovi yuborildi. Admin tasdiqlagach faollashadi", 'success');
      setSelected(null);
      setCardInfo('');
      setReceiptNote('');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const body = (
    <div className={`vip-store${onClose ? ' vip-store-modal' : ''}`}>
      <header className="vip-store-hero">
        <div className="vip-store-hero-icon">
          <Crown size={26} color="#fbbf24" />
        </div>
        <div className="vip-store-hero-text">
          <span className="vip-store-eyebrow">
            <Sparkles size={13} /> Royal Luxury
          </span>
          <h1>VIP Obuna &amp; Verified Nishon</h1>
          <p>Rasmiy tasdiq, oltin maqom va biznes imtiyozlari — to‘liq Supabase orqali.</p>
        </div>
        {onClose && (
          <button type="button" className="vip-store-close" onClick={onClose} aria-label="Yopish">
            <X size={18} />
          </button>
        )}
      </header>

      <div className="vip-status-bar">
        <span className={`vip-status-chip${verifiedActive ? ' on' : ''}`}>
          <BadgeCheck size={15} /> Verified: {verifiedActive ? 'Faol' : 'Faol emas'}
        </span>
        <span className={`vip-status-chip${vipActive ? ' on' : ''}`}>
          <Crown size={15} /> VIP:{' '}
          {vipActive && profile?.vip_until
            ? `${new Date(profile.vip_until).toLocaleDateString('uz-UZ')} gacha`
            : 'Faol emas'}
        </span>
      </div>

      <div className="vip-plans">
        {VIP_PLANS.map((plan) => {
          const Icon = PLAN_ICONS[plan.Icon as keyof typeof PLAN_ICONS] ?? Crown;
          return (
            <article key={plan.key} className={`vip-plan${plan.featured ? ' featured' : ''}`}>
              <div className="vip-plan-top">
                <span className="vip-plan-icon">
                  <Icon size={22} />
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
                    <Check size={14} /> {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`vip-plan-btn${plan.featured ? ' gold' : ''}`}
                onClick={() => {
                  setSelected(plan);
                  setCardInfo('');
                  setReceiptNote('');
                }}
              >
                <CreditCard size={15} /> Tanlash va to‘lash
              </button>
            </article>
          );
        })}
      </div>

      <section className="vip-store-info">
        <ShieldCheck size={18} color="#fbbf24" />
        <div>
          <b>Halol va shaffof to‘lov</b>
          <p>
            To‘lovdan so‘ng so‘rovingiz <code>payment_requests</code> jadvaliga tushadi. Admin chekni tasdiqlagach,
            <code>profiles.is_verified</code> va <code>profiles.vip_until</code> avtomatik faollashadi.
          </p>
        </div>
      </section>

      {requests.length > 0 && (
        <section className="vip-requests">
          <h3>Mening to‘lov so‘rovlarim</h3>
          <div className="vip-request-list">
            {requests.slice(0, 8).map((r) => (
              <div className="vip-request" key={r.id}>
                <div>
                  <b>{PLAN_BY_SERVICE[r.service_type]?.name || (r.service_type === 'top_listing' ? 'TOP E’lon' : r.service_type)}</b>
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

  const paymentModal = selected
    ? createPortal(
        <div
          className="vip-pay-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <form className="vip-pay-modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
            <div className="vip-pay-head">
              <div>
                <span className="muted small">To‘lov oynasi</span>
                <h3>{selected.name}</h3>
              </div>
              <button type="button" className="vip-store-close" onClick={() => setSelected(null)} aria-label="Yopish">
                <X size={18} />
              </button>
            </div>

            <div className="vip-pay-sum">
              <span>Jami to‘lov</span>
              <b>{formatUzs(selected.price)}</b>
            </div>

            <div className="vip-pay-tabs">
              <button
                type="button"
                className={method === 'card' ? 'active' : ''}
                onClick={() => setMethod('card')}
              >
                <CreditCard size={15} /> Ota-ona / Admin karta
              </button>
              <button
                type="button"
                className={method === 'telegram' ? 'active' : ''}
                onClick={() => setMethod('telegram')}
              >
                <Send size={15} /> Telegram chek
              </button>
            </div>

            {method === 'card' ? (
              <div className="vip-pay-method">
                <p className="muted small">
                  Admin karta raqamini <b>@muhammadalitel</b> orqali oling va to‘lov chekini yuboring.
                </p>
                <label>
                  <span>Karta raqami / oxirgi 4 xona</span>
                  <input
                    value={cardInfo}
                    onChange={(e) => setCardInfo(e.target.value)}
                    placeholder="Masalan: 8600 **** **** 1234"
                    maxLength={80}
                    required
                  />
                </label>
              </div>
            ) : (
              <div className="vip-pay-method">
                <p className="muted small">
                  <b>@muhammadalitel</b> ga summani yuborib, to‘lov cheki skrinshotini yoki tranzaksiya kodini yozing.
                </p>
                <a className="vip-telegram-link" href={PAYMENT_TELEGRAM} target="_blank" rel="noreferrer">
                  <Send size={15} /> @muhammadalitel ga o‘tish <ExternalLink size={13} />
                </a>
              </div>
            )}

            <label className="vip-pay-note">
              <span>Chek / tranzaksiya izohi (ixtiyoriy)</span>
              <textarea
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                placeholder="Tranzaksiya kodi, Telegram username yoki izoh..."
                rows={2}
                maxLength={400}
              />
            </label>

            <div className="vip-pay-foot">
              <button type="button" className="btn-outline" onClick={() => setSelected(null)}>
                Bekor qilish
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                <ShieldCheck size={15} /> {busy ? 'Yuborilmoqda...' : "So'rovni yuborish"}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )
    : null;

  if (onClose) {
    return createPortal(
      <div
        className="vip-store-overlay"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {body}
        {paymentModal}
      </div>,
      document.body
    );
  }

  return (
    <>
      {body}
      {paymentModal}
    </>
  );
}

export default VipStore;
