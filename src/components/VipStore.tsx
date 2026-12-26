import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  Crown,
  CreditCard,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  SERVICE_LABELS,
  VIP_PLANS,
  createPaymentRequest,
  fetchPaymentRequests,
  fetchVipProfile,
  formatUzs,
  type PaymentRequest,
  type ServiceType,
  type VipProfile,
} from '../lib/monetization';
import { sendTelegramMessage } from '../utils/telegram';
import { SecureCheckoutModal } from './SecureCheckoutModal';
import '../styles/vip-store.css';

const PLAN_ICONS = { BadgeCheck, Crown, BriefcaseBusiness };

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

  const handleConfirm = async (payload: { receiptNote: string }) => {
    if (!selected || !username) return;
    try {
      await createPaymentRequest({
        username,
        service_type: selected.key as ServiceType,
        amount_uzs: selected.price,
        receipt_note: payload.receiptNote,
      });
      void sendTelegramMessage(
        [
          "💳 Yangi to'lov keldi!",
          `Foydalanuvchi: @${username}`,
          `Paket: ${selected.name}`,
          `Summa: ${formatUzs(selected.price)}`,
          `Izoh: ${payload.receiptNote || '-'}`,
        ].join('\n')
      );
      showToast("To'lov so'rovi yuborildi. Admin tasdiqlagach faollashadi", 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      throw err;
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
                onClick={() => setSelected(plan)}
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
            To‘lov cheki yuborilgandan so‘ng Admin 5–15 daqiqa ichida tekshirib tasdiqlaydi va profilingizda VIP /
            Verified maqomi avtomatik yonadi.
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

  const paymentModal = selected ? (
    <SecureCheckoutModal
      order={{
        title: selected.name,
        subtitle: selected.features[0],
        subtotal: selected.price,
        discountLabel: 'Chegirma / bonus',
        discountAmount: 0,
        total: selected.price,
        note: "To'lovdan so'ng admin tasdiqlaydi va VIP/Verified maqomi avtomatik yoqiladi.",
      }}
      onClose={() => setSelected(null)}
      onConfirm={handleConfirm}
    />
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
