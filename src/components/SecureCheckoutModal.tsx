import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  ImagePlus,
  Landmark,
  Lock,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { formatUzs } from '../lib/monetization';
import {
  fetchPaymentReceiver,
  getPaymentReceiver,
  subscribePaymentReceiver,
  subscribeRemotePaymentReceiver,
} from '../lib/paymentSettings';
import '../styles/secure-checkout.css';

export type CheckoutMethod = 'card' | 'international';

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
  onConfirm: (payload: { method: CheckoutMethod; receiptNote: string; receiptDataUrl?: string }) => Promise<void>;
}

export function SecureCheckoutModal({ order, onClose, onConfirm }: Props) {
  const [openMethod, setOpenMethod] = useState<CheckoutMethod>('card');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [receiver, setReceiver] = useState(getPaymentReceiver());

  const [cardName, setCardName] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardReceipt, setCardReceipt] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string>('');

  const [intlName, setIntlName] = useState('');
  const [intlReceipt, setIntlReceipt] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void fetchPaymentReceiver().then(setReceiver);
    const stopLocal = subscribePaymentReceiver(() => setReceiver(getPaymentReceiver()));
    const stopRemote = subscribeRemotePaymentReceiver(() => setReceiver(getPaymentReceiver()));
    return () => {
      stopLocal();
      stopRemote();
    };
  }, []);

  const discount = Math.max(0, order.discountAmount || 0);

  const copyCard = async () => {
    const value = (receiver.cardNumber || '').replace(/\s/g, '');
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const onReceiptFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setReceiptFile(file);
    if (!file) {
      setReceiptPreview('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setReceiptPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const cardNameOk = cardName.trim().length >= 3;
  const cardLast4Ok = cardLast4.replace(/\D/g, '').length === 4;
  const cardReceiptOk = !!receiptFile;
  const canSubmitCard = cardNameOk && cardLast4Ok && cardReceiptOk && !busy;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    let receiptNote = '';
    if (openMethod === 'card') {
      if (!cardReceiptOk) {
        setError("❌ Avval kartaga to'lov qiling va chek rasmini yuklang!");
        return;
      }
      if (!cardNameOk || !cardLast4Ok) {
        setError("❌ To'lovchi ismi (kamida 3 harf) va karta oxirgi 4 raqamini to'liq kiriting!");
        return;
      }
      receiptNote = [
        'Usul: Uzcard/Humo (Payme/Click/Uzum)',
        `Qabul qiluvchi: ${receiver.cardHolder || 'Admin'} ${receiver.cardNumber ? '(' + receiver.cardNumber + ')' : ''}`.trim(),
        `To'lovchi: ${cardName.trim()}`,
        `Karta oxirgi 4: ${cardLast4.replace(/\D/g, '').slice(-4)}`,
        cardReceipt.trim() ? `Izoh: ${cardReceipt.trim()}` : '',
        receiptFile ? `Chek fayl: ${receiptFile.name}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    } else if (openMethod === 'international') {
      if (!intlName.trim()) {
        setError("❌ To'lovchi ismini kiriting!");
        return;
      }
      receiptNote = [
        'Usul: Visa/Mastercard (xalqaro)',
        `To'lovchi: ${intlName.trim()}`,
        intlReceipt.trim() ? `Chek/izoh: ${intlReceipt.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    } else {
      return;
    }

    setBusy(true);
    try {
      await onConfirm({ method: openMethod, receiptNote, receiptDataUrl: receiptPreview || undefined });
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
                  To&apos;lovingiz Payme / Click / Uzum Bank orqali admin kartasiga o&apos;tkaziladi va chek
                  orqali Admin Panelda tasdiqlanadi. InstaZamin karta CVV yoki to&apos;liq maxfiy
                  ma&apos;lumotlaringizni so&apos;ramaydi va saqlamaydi.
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
                      <b className="sco-receiver-card">{receiver.cardNumber || 'Admin karta raqami kiritilmagan'}</b>
                      <span className="sco-receiver-name">{receiver.cardHolder || "Karta egasi ko'rsatilmagan"}</span>
                    </div>
                    <button type="button" className="sco-copy" onClick={copyCard} disabled={!receiver.cardNumber}>
                      {copied ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                      {copied ? 'Nusxalandi' : 'Nusxalash'}
                    </button>
                  </div>

                  <div className="sco-fast-pay">
                    <a className="sco-fast-btn payme" href="https://payme.uz/home/transfer" target="_blank" rel="noopener noreferrer">
                      <CreditCard size={14} /> Payme orqali o'tkazish
                    </a>
                    <a className="sco-fast-btn click" href="https://my.click.uz/" target="_blank" rel="noopener noreferrer">
                      <Landmark size={14} /> Click orqali o'tkazish
                    </a>
                    <a className="sco-fast-btn uzum" href="https://uzumbank.uz/transfer" target="_blank" rel="noopener noreferrer">
                      <ExternalLink size={14} /> Uzum Bank
                    </a>
                  </div>

                  <label className="sco-field">
                    <span>Ism-familiya (to'lovchi)</span>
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
                    <span>Chek rasmini yuklash</span>
                    <div className="sco-upload">
                      <input id="sco-receipt-file" type="file" accept="image/*" onChange={onReceiptFile} />
                      <label htmlFor="sco-receipt-file" className="sco-upload-btn">
                        <Upload size={15} /> {receiptFile ? receiptFile.name : 'Chek rasmini tanlash'}
                      </label>
                      {receiptPreview && (
                        <div className="sco-receipt-preview">
                          <img src={receiptPreview} alt="Chek" />
                        </div>
                      )}
                    </div>
                  </label>

                  <label className="sco-field">
                    <span>O'tkazma izohi (ixtiyoriy)</span>
                    <textarea
                      value={cardReceipt}
                      onChange={(e) => setCardReceipt(e.target.value)}
                      placeholder="Tranzaksiya ID, vaqt yoki qisqa izoh..."
                      rows={2}
                    />
                  </label>
                  <p className="sco-hint"><ImagePlus size={13} /> Chek rasmi majburiy. Ism (kamida 3 harf) va karta oxirgi 4 raqami to‘liq bo‘lsin.</p>
                  {error && openMethod === 'card' && <p className="sco-error" role="alert">{error}</p>}
                  <button type="submit" className="sco-pay-btn" disabled={openMethod === 'card' ? !canSubmitCard : (busy || !intlName.trim())}>
                    <ShieldCheck size={15} /> {busy ? 'Yuborilmoqda...' : "To'lovni tasdiqlashga yuborish"}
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
                      Xalqaro Visa/Mastercard orqali to&apos;lov uchun admin bilan bog&apos;lanib yo&apos;riqnoma oling.
                      To&apos;lovdan so&apos;ng chek/izohni kiriting — Admin Panelda tasdiqlanadi.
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

          </section>
        </div>
      </form>
    </div>,
    document.body
  );
}
