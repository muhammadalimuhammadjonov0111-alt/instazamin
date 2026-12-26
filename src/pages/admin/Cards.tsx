import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  ShieldX,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  SERVICE_LABELS,
  approvePaymentRequest,
  fetchPaymentRequests,
  formatUzs,
  rejectPaymentRequest,
  type PaymentRequest,
} from '../../lib/monetization';
import {
  extractReceiptImage,
  fetchPaymentReceiver,
  formatCardNumber,
  getPaymentReceiver,
  savePaymentReceiver,
  subscribePaymentReceiver,
  subscribeRemotePaymentReceiver,
  type PaymentReceiver,
} from '../../lib/paymentSettings';
import '../../styles/admin-common.css';
import '../../styles/admin-cards.css';

function statusLabel(status: string) {
  if (status === 'approved') return { text: 'Tasdiqlangan', cls: 'ok' };
  if (status === 'rejected') return { text: 'Rad etilgan', cls: 'bad' };
  return { text: 'Kutilmoqda', cls: 'wait' };
}

function serviceLabel(type: string) {
  return SERVICE_LABELS[type] || type;
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Admin: qabul qiluvchi karta sozlamasi va foydalanuvchi to'lov cheklari. */
export default function Cards() {
  const { showToast } = useToast();
  const [receiver, setReceiver] = useState<PaymentReceiver>(getPaymentReceiver);
  const [cardNumber, setCardNumber] = useState(() => getPaymentReceiver().cardNumber);
  const [cardHolder, setCardHolder] = useState(() => getPaymentReceiver().cardHolder);
  const [savingCard, setSavingCard] = useState(false);

  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [preview, setPreview] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchPaymentRequests();
      setRequests(list.filter((r) => r.service_type !== 'payment_receiver_config'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "To'lovlarni yuklab bo'lmadi", 'error');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
    const sync = () => void load();
    window.addEventListener('iz:monetization-changed', sync);
    return () => window.removeEventListener('iz:monetization-changed', sync);
  }, [load]);

  useEffect(() => {
    const apply = (next: PaymentReceiver) => {
      setReceiver(next);
      setCardNumber(next.cardNumber);
      setCardHolder(next.cardHolder);
    };
    void fetchPaymentReceiver().then(apply);
    const a = subscribePaymentReceiver(() => apply(getPaymentReceiver()));
    const b = subscribeRemotePaymentReceiver(() => apply(getPaymentReceiver()));
    return () => {
      a();
      b();
    };
  }, []);

  const onSaveCard = async (e: FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length !== 16) {
      showToast('16 xonali karta raqamini kiriting', 'error');
      return;
    }
    if (!cardHolder.trim()) {
      showToast('Karta egasi ismini kiriting', 'error');
      return;
    }
    setSavingCard(true);
    const ok = await savePaymentReceiver({
      cardNumber: formatCardNumber(digits),
      cardHolder: cardHolder.trim().toUpperCase(),
    });
    setSavingCard(false);
    showToast(
      ok
        ? 'Karta saqlandi — barcha to‘lov oynalarida avtomatik ko‘rinadi'
        : 'Karta ushbu qurilmada saqlandi (Supabase yozishda xatolik)',
      ok ? 'success' : 'info'
    );
  };

  const approve = async (req: PaymentRequest) => {
    setBusyId(req.id);
    try {
      await approvePaymentRequest(req);
      showToast('Tasdiqlandi — VIP/TOP avtomatik yoqildi', 'success');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (id: string) => {
    setBusyId(id);
    try {
      await rejectPaymentRequest(id);
      showToast("So'rov rad etildi", 'info');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const shown = requests.filter((r) => (filter === 'all' ? true : r.status === filter));
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="admin-page cards-page">
      <div className="admin-page-head">
        <div>
          <h1>Karta va To&apos;lovlar</h1>
          <p>Qabul qiluvchi karta va foydalanuvchilar yuborgan to&apos;lov cheklari.</p>
        </div>
        <button type="button" className="admin-refresh" onClick={() => void load()}>
          <RefreshCw size={16} /> Yangilash
        </button>
      </div>

      <div className="cards-layout">
        <section className="admin-card cards-receiver">
          <div className="cards-receiver-head">
            <span className="cards-receiver-icon"><CreditCard size={22} /></span>
            <div>
              <h3>Qabul qiluvchi karta</h3>
              <p className="muted">Bu karta barcha to&apos;lov oynalarida foydalanuvchilarga avtomatik ko&apos;rinadi.</p>
            </div>
          </div>

          <div className="cards-preview" aria-label="Karta ko'rinishi">
            <div className="cards-preview-top">
              <Wallet size={20} />
              <span>InstaZamin Pay</span>
            </div>
            <div className="cards-preview-number">{receiver.cardNumber || '8600 0000 0000 0000'}</div>
            <div className="cards-preview-bottom">
              <div>
                <span className="cards-preview-label">Karta egasi</span>
                <b>{receiver.cardHolder || 'ISM FAMILIYA'}</b>
              </div>
              <BadgeCheck size={26} className="cards-preview-badge" />
            </div>
          </div>

          <form className="cards-form" onSubmit={onSaveCard}>
            <label className="cards-field">
              <span><CreditCard size={14} /> 16 xonali karta raqami</span>
              <input
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                placeholder="8600 1234 5678 9012"
                inputMode="numeric"
                maxLength={19}
                autoComplete="cc-number"
              />
            </label>
            <label className="cards-field">
              <span><User size={14} /> Karta egasi ismi</span>
              <input
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                placeholder="ISM FAMILIYA"
                maxLength={60}
                autoComplete="cc-name"
              />
            </label>
            <button type="submit" className="cards-save-btn" disabled={savingCard}>
              {savingCard ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
              {savingCard ? 'Saqlanmoqda...' : 'Karta ma’lumotlarini saqlash'}
            </button>
          </form>
        </section>

        <section className="admin-card cards-stats">
          <div className="cards-stat">
            <span className="cards-stat-icon wait"><Loader2 size={18} /></span>
            <div>
              <b>{pendingCount}</b>
              <span>Kutilayotgan</span>
            </div>
          </div>
          <div className="cards-stat">
            <span className="cards-stat-icon ok"><CheckCircle2 size={18} /></span>
            <div>
              <b>{requests.filter((r) => r.status === 'approved').length}</b>
              <span>Tasdiqlangan</span>
            </div>
          </div>
          <div className="cards-stat">
            <span className="cards-stat-icon bad"><XCircle size={18} /></span>
            <div>
              <b>{requests.filter((r) => r.status === 'rejected').length}</b>
              <span>Rad etilgan</span>
            </div>
          </div>
          <div className="cards-stat">
            <span className="cards-stat-icon all"><Wallet size={18} /></span>
            <div>
              <b>{requests.length}</b>
              <span>Jami so&apos;rov</span>
            </div>
          </div>
        </section>
      </div>

      <section className="admin-card cards-table-card">
        <div className="cards-table-head">
          <div>
            <h3>To&apos;lov cheklari</h3>
            <p className="muted">Foydalanuvchilar yuborgan to&apos;lovlar. Tasdiqlasangiz VIP/TOP avtomatik yoqiladi.</p>
          </div>
          <div className="cards-filters">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`cards-filter${filter === f ? ' active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'Barchasi' : f === 'pending' ? 'Kutilmoqda' : f === 'approved' ? 'Tasdiqlangan' : 'Rad etilgan'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="cards-loading"><Loader2 size={22} className="spin" /> Yuklanmoqda...</div>
        ) : shown.length === 0 ? (
          <div className="cards-empty">
            <ImageIcon size={28} />
            <p>Hozircha to&apos;lov so&apos;rovlari yo&apos;q.</p>
          </div>
        ) : (
          <div className="cards-table-wrap">
            <table className="cards-table">
              <thead>
                <tr>
                  <th>Foydalanuvchi</th>
                  <th>Xizmat</th>
                  <th>Summa</th>
                  <th>Chek</th>
                  <th>Sana</th>
                  <th>Holat</th>
                  <th>Amal</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((req) => {
                  const receipt = extractReceiptImage(req.receipt_note);
                  const st = statusLabel(req.status);
                  const busy = busyId === req.id;
                  return (
                    <tr key={req.id}>
                      <td>
                        <div className="cards-user">
                          <span className="cards-user-avatar">{(req.username || '?').slice(0, 1).toUpperCase()}</span>
                          <div>
                            <b>@{req.username || 'noma’lum'}</b>
                            <span className="muted small">{req.user_id.slice(0, 8)}…</span>
                          </div>
                        </div>
                      </td>
                      <td><span className="cards-service">{serviceLabel(req.service_type)}</span></td>
                      <td><b className="cards-amount">{formatUzs(req.amount_uzs)}</b></td>
                      <td>
                        {receipt ? (
                          <button type="button" className="cards-receipt-thumb" onClick={() => setPreview(receipt)} title="Chekni kattalashtirish">
                            <img src={receipt} alt="Chek" />
                            <span><ExternalLink size={12} /></span>
                          </button>
                        ) : (
                          <span className="muted small">Chek yo‘q</span>
                        )}
                        {req.receipt_note && !receipt && (
                          <span className="cards-note" title={req.receipt_note}>{req.receipt_note.slice(0, 36)}</span>
                        )}
                      </td>
                      <td className="muted small">{fmtDate(req.created_at)}</td>
                      <td><span className={`cards-status ${st.cls}`}>{st.text}</span></td>
                      <td>
                        {req.status === 'pending' ? (
                          <div className="cards-actions">
                            <button type="button" className="cards-btn approve" disabled={busy} onClick={() => void approve(req)}>
                              {busy ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                              Tasdiqlash
                            </button>
                            <button type="button" className="cards-btn reject" disabled={busy} onClick={() => void reject(req.id)}>
                              <ShieldX size={14} /> Rad etish
                            </button>
                          </div>
                        ) : (
                          <span className="muted small">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {preview && (
        <div className="cards-lightbox" role="dialog" aria-modal="true" onClick={() => setPreview(null)}>
          <div className="cards-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="cards-lightbox-bar">
              <b><ImageIcon size={16} /> To&apos;lov cheki</b>
              <button type="button" className="cards-lightbox-close" onClick={() => setPreview(null)} aria-label="Yopish">
                <XCircle size={22} />
              </button>
            </div>
            <img src={preview} alt="To'lov cheki" className="cards-lightbox-img" />
          </div>
        </div>
      )}
    </div>
  );
}
