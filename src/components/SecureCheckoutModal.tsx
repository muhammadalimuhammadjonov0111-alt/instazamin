import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Bot,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  Lock,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatUzs } from '../lib/monetization';
import '../styles/secure-checkout.css';

export type CheckoutMethod = 'card' | 'international' | 'telegram';

export interface CheckoutOrder {
  title: string;
  subtitle?: string;
  subtotal: number;
  discountLabel?: string;
  discountAmount?: number;
  total: number;
  note?: string;
}

interface Props {
  order: CheckoutOrder;
  onClose: () => void;
  onConfirm: (payload: { method: CheckoutMethod; receiptNote: string }) => Promise<void>;
}

const RECEIVER_CARD = '8600 0000 0000 0000';
const RECEIVER_NAME = 'InstaZamin Admin';
const TELEGRAM_BOT = 'https://t.me/instazamin_bot';

export function SecureCheckoutModal({ order, onClose, onConfirm }: Props) {
  const [openMethod, setOpenMethod] = useState<CheckoutMethod>('card');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const [cardName, setCardName] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardReceipt, setCardReceipt] = useState('');

  const [intlName, setIntlName] = useState('');
  const [intlReceipt, setIntlReceipt] = useState('');

  const [tgNote, setTgNote] = useState('');

  const discount = Math.max(0, order.discountAmount || 0);

  const copyCard = async () => {
    try {
      await navigator.clipboard.writeText(RECEIVER_CARD.replace(/\s/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    let receiptNote = '';
    if (openMethod === 'card') {
      if (!cardName.trim() || !cardLast4.trim()) return;
      receiptNote = [
        'Usul: Uzcard/Humo (Payme/Click)',
        `To'lovchi: ${cardName.trim()}`,
        `Karta oxirgi 4: ${cardLast4.replace(/\D/g, '').slice(-4)}`,
        cardReceipt.trim() ? `Chek/izoh: ${cardReceipt.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    } else if (openMethod === 'international') {
      if (!intlName.trim()) return;
      receiptNote = [
        'Usul: Visa/Mastercard (xalqaro)',
        `To'lovchi: ${intlName.trim()}`,
        intlReceipt.trim() ? `Chek/izoh: ${intlReceipt.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    } else {
      receiptNote = ['Usul: Telegram Bot/Stars', tgNote.trim() ? `Izoh: ${tgNote.trim()}` : '']
        .filter(Boolean)
        .join(' | ');
      window.open(TELEGRAM_BOT, '_blank', 'noopener,noreferrer');
    }

    setBusy(true);
    try {
      await onConfirm({ method: openMethod, receiptNote });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const MethodHead = ({
    id,
    icon,
    title,
    sub,
  }: {
    id: CheckoutMethod;
    icon: React.ReactNode;
    title: string;
    sub: string;
  }) => {
    const active = openMethod === id;
    return (
      <button
        type="button"
        className={`sco-acc-head${active ? ' active' : ''}`}
        onClick={() => setOpenMethod(id)}
        aria-expanded={active}
      >
        <span className="sco-acc-icon">{icon}</span>
        <span className="sco-acc-title">
          <b>{title}</b>
          <span>{sub}</span>
        </span>
        <ChevronDown size={18} className={`sco-acc-chev${active ? ' open' : ''}`} />
      </button>
    );
  };

  return createPortal(
    <div
      className="sco-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="sco-modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sco-top">
          <div className="sco-top-title">
            <span className="sco-lock">
              <Lock size={18} />
            </span>
            <div>
              <h2>Secure Checkout</h2>
              <p>Xavfsiz to&apos;lov. Karta CVV kodi so&apos;ralmaydi va saqlanmaydi.</p>
            </div>
          </div>
          <button type="button" className="sco-close" onClick={onClose} aria-label="Yopish">
            <X size={18} />
          </button>
        </div>

        <div className="sco-body">
          <section className="sco-left">
            <span className="sco-label">Buyurtma tafsiloti</span>
            <div className="sco-order-card">
              <div className="sco-order-name">
                <span className="sco-order-badge">
                  <BadgeCheck size={16} />
                </span>
                <div>
                  <b>{order.title}</b>
                  {order.subtitle && <p>{order.subtitle}</p>}
                </div>
              </div>

              <div className="sco-lines">
                <div className="sco-line">
                  <span>Subtotal</span>
                  <span>{formatUzs(order.subtotal)}</span>
                </div>
                <div className="sco-line">
                  <span>{order.discountLabel || 'Chegirma / bonus'}</span>
                  <span className={discount > 0 ? 'sco-green' : ''}>
                    {discount > 0 ? `- ${formatUzs(discount)}` : '—'}
                  </span>
                </div>
                <div className="sco-line total">
                  <span>Total</span>
                  <b>{formatUzs(order.total)}</b>
                </div>
              </div>
            </div>

            <div className="sco-safe-note">
              <ShieldCheck size={18} />
              <div>
                <b>100% xavfsiz va qonuniy</b>
                <p>
                  To&apos;lovingiz to&apos;g&apos;ridan-to&apos;g&apos;ri Payme/Click/Telegram orqali amalga
                  oshiriladi. InstaZamin sizning karta CVV yoki to&apos;liq maxfiy ma&apos;lumotlaringizni so&apos;ramaydi
                  va saqlamaydi.
                </p>
              </div>
            </div>
            {order.note && <p className="sco-order-note">{order.note}</p>}
          </section>

          <section className="sco-right">
            <span className="sco-label">To&apos;lov usuli</span>

            <div className={`sco-acc${openMethod === 'card' ? ' open' : ''}`}>
              <MethodHead
                id="card"
                icon={<CreditCard size={18} />}
                title="Uzcard / Humo"
                sub="Payme / Click orqali o'tkazma"
              />
              {openMethod === 'card' && (
                <div className="sco-acc-body">
                  <div className="sco-receiver">
                    <div>
                      <span className="sco-receiver-label">Qabul qiluvchi karta</span>
                      <b className="sco-receiver-card">{RECEIVER_CARD}</b>
                      <span className="sco-receiver-name">{RECEIVER_NAME}</span>
                    </div>
                    <button type="button" className="sco-copy" onClick={copyCard}>
                      {copied ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                      {copied ? 'Nusxalandi' : 'Nusxalash'}
                    </button>
                  </div>

                  <label className="sco-field">
                    <span>Ism-familiya</span>
                    <input
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="To'lovchi ismi"
                      required={openMethod === 'card'}
                    />
                  </label>
                  <label className="sco-field">
                    <span>Karta oxirgi 4 raqami</span>
                    <input
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="1234"
                      inputMode="numeric"
                      maxLength={4}
                      required={openMethod === 'card'}
                    />
                  </label>
                  <label className="sco-field">
                    <span>To&apos;lov cheki / izoh</span>
                    <textarea
                      value={cardReceipt}
                      onChange={(e) => setCardReceipt(e.target.value)}
                      placeholder="Tranzaksiya ID, vaqt yoki qisqa izoh..."
                      rows={2}
                    />
                  </label>
                  <button type="submit" className="sco-pay-btn" disabled={busy}>
                    <Lock size={15} /> {busy ? 'Yuborilmoqda...' : `To'lash (Pay) — ${formatUzs(order.total)}`}
                  </button>
                </div>
              )}
            </div>

            <div className={`sco-acc${openMethod === 'international' ? ' open' : ''}`}>
              <MethodHead
                id="international"
                icon={<Globe size={18} />}
                title="Visa / Mastercard"
                sub="Xalqaro o'tkazma"
              />
              {openMethod === 'international' && (
                <div className="sco-acc-body">
                  <div className="sco-info-box">
                    <p>
                      Xalqaro Visa/Mastercard orqali to&apos;lov uchun admin bilan bog&apos;laning yoki Telegram bot orqali
                      to&apos;lov yo&apos;riqnomasini oling. To&apos;lovdan so&apos;ng chek/izohni kiriting — admin tasdiqlaydi.
                    </p>
                  </div>
                  <label className="sco-field">
                    <span>To&apos;lovchi ismi</span>
                    <input
                      value={intlName}
                      onChange={(e) => setIntlName(e.target.value)}
                      placeholder="Ism-familiya"
                      required={openMethod === 'international'}
                    />
                  </label>
                  <label className="sco-field">
                    <span>Chek / tranzaksiya izohi</span>
                    <textarea
                      value={intlReceipt}
                      onChange={(e) => setIntlReceipt(e.target.value)}
                      placeholder="Transfer reference, skrinshot haqida izoh..."
                      rows={2}
                    />
                  </label>
                  <button type="submit" className="sco-pay-btn" disabled={busy}>
                    <Lock size={15} /> {busy ? 'Yuborilmoqda...' : `To'lash (Pay) — ${formatUzs(order.total)}`}
                  </button>
                </div>
              )}
            </div>

            <div className={`sco-acc${openMethod === 'telegram' ? ' open' : ''}`}>
              <MethodHead
                id="telegram"
                icon={<Bot size={18} />}
                title="Telegram Stars / Bot"
                sub="Tezkor to'lov"
              />
              {openMethod === 'telegram' && (
                <div className="sco-acc-body">
                  <div className="sco-info-box">
                    <p>
                      Telegram bot orqali tezkor to&apos;lov qiling. To&apos;lovdan keyin so&apos;rov adminga yuboriladi va
                      tasdiqlangach xizmat faollashadi.
                    </p>
                  </div>
                  <a className="sco-tg-link" href={TELEGRAM_BOT} target="_blank" rel="noopener noreferrer">
                    <Send size={15} /> @instazamin_bot ni ochish <ExternalLink size={14} />
                  </a>
                  <label className="sco-field">
                    <span>Izoh (ixtiyoriy)</span>
                    <input
                      value={tgNote}
                      onChange={(e) => setTgNote(e.target.value)}
                      placeholder="Telegram username yoki to'lov izohi"
                    />
                  </label>
                  <button type="submit" className="sco-pay-btn" disabled={busy}>
                    <Bot size={15} /> {busy ? 'Yuborilmoqda...' : "Bot orqali to'lovni yuborish"}
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </form>
    </div>,
    document.body
  );
}
