import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Crown,
  ExternalLink,
  Megaphone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MediaPicker } from './MediaPicker';
import {
  PLAN_BY_SERVICE,
  approvePaymentRequest,
  createSponsoredAd,
  deleteMarketListing,
  deleteSponsoredAd,
  fetchAllSponsoredAds,
  fetchMarketListings,
  fetchPaymentRequests,
  formatUzs,
  rejectPaymentRequest,
  updateSponsoredAd,
  type MarketListing,
  type PaymentRequest,
  type SponsoredAd,
} from '../lib/monetization';
import '../styles/admin-monetization.css';

type Tab = 'requests' | 'ads' | 'market';

interface AdminMonetizationProps {
  onClose?: () => void;
}

/** Faqat admin uchun Monetizatsiya Boshqaruvi: to'lovlar + hamkorlik reklamalari. */
export function AdminMonetization({ onClose }: AdminMonetizationProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.username?.toLowerCase() === 'admin';
  const [tab, setTab] = useState<Tab>('requests');
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [ads, setAds] = useState<SponsoredAd[]>([]);
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sponsorName, setSponsorName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [actionUrl, setActionUrl] = useState('https://t.me/instazaminn');
  const [buttonText, setButtonText] = useState('Batafsil');
  const [image, setImage] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    const [r, a, m] = await Promise.all([
      fetchPaymentRequests().catch(() => [] as PaymentRequest[]),
      fetchAllSponsoredAds().catch(() => [] as SponsoredAd[]),
      fetchMarketListings().catch(() => [] as MarketListing[]),
    ]);
    setRequests(r);
    setAds(a);
    setListings(m);
  }, [isAdmin]);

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

  if (!isAdmin) return null;

  const approve = async (req: PaymentRequest) => {
    setBusyId(req.id);
    try {
      await approvePaymentRequest(req);
      showToast('Tasdiqlandi — imtiyoz avtomatik faollashdi', 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (id: string) => {
    setBusyId(id);
    try {
      await rejectPaymentRequest(id);
      showToast("So'rov rad etildi");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusyId(null);
    }
  };

  const addAd = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createSponsoredAd({
        sponsor_name: sponsorName.trim(),
        title: title.trim(),
        description: description.trim(),
        image_url: image,
        action_url: actionUrl.trim(),
        button_text: buttonText.trim() || 'Batafsil',
        is_active: true,
      });
      showToast('Hamkorlik reklamasi qo‘shildi', 'success');
      setSponsorName('');
      setTitle('');
      setDescription('');
      setImage('');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setSaving(false);
    }
  };

  const toggleAd = async (ad: SponsoredAd) => {
    try {
      await updateSponsoredAd(ad.id, { is_active: !ad.is_active });
      showToast(ad.is_active ? 'Reklama o‘chirildi' : 'Reklama yoqildi');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const removeAd = async (id: string) => {
    try {
      await deleteSponsoredAd(id);
      showToast('Reklama o‘chirildi');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const removeListing = async (id: string) => {
    try {
      await deleteMarketListing(id);
      showToast("E'lon o'chirildi");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const body = (
    <div className={`admin-monetization${onClose ? ' as-modal' : ''}`}>
      <header className="am-hero">
        <span className="am-hero-icon">
          <Wallet size={22} color="#fbbf24" />
        </span>
        <div>
          <span className="am-eyebrow">
            <ShieldCheck size={12} /> Faqat Admin
          </span>
          <h1>Monetizatsiya Boshqaruvi</h1>
          <p>VIP / Verified / TOP so‘rovlari va Hamkorlik reklamalari — Supabase orqali.</p>
        </div>
        {onClose && (
          <button type="button" className="am-close" onClick={onClose} aria-label="Yopish">
            <X size={18} />
          </button>
        )}
      </header>

      <div className="am-tabs">
        <button type="button" className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')}>
          <Wallet size={15} /> To‘lov so‘rovlari
          {pendingCount > 0 && <span className="am-count">{pendingCount}</span>}
        </button>
        <button type="button" className={tab === 'ads' ? 'active' : ''} onClick={() => setTab('ads')}>
          <Megaphone size={15} /> Hamkorlik reklamalari
        </button>
        <button type="button" className={tab === 'market' ? 'active' : ''} onClick={() => setTab('market')}>
          <ShoppingBag size={15} /> Market e’lonlari
        </button>
      </div>

      {tab === 'requests' && (
        <section className="am-section">
          {requests.length === 0 ? (
            <p className="am-empty muted">Hozircha to‘lov so‘rovi yo‘q.</p>
          ) : (
            <div className="am-list">
              {requests.map((r) => (
                <div className={`am-request${r.status === 'pending' ? ' pending' : ''}`} key={r.id}>
                  <div className="am-req-main">
                    <div className="am-req-top">
                      <b>@{r.username || 'noma’lum'}</b>
                      <span className={`am-status ${r.status}`}>
                        {r.status === 'approved' ? 'Tasdiqlangan' : r.status === 'rejected' ? 'Rad etilgan' : 'Kutilmoqda'}
                      </span>
                    </div>
                    <div className="am-req-sub">
                      <span>{PLAN_BY_SERVICE[r.service_type]?.name || (r.service_type === 'top_listing' ? 'TOP E’lon (7 kun)' : r.service_type)}</span>
                      <span className="am-req-amount">{formatUzs(r.amount_uzs)}</span>
                    </div>
                    {r.receipt_note && <p className="am-req-note">{r.receipt_note}</p>}
                    <span className="muted small">{new Date(r.created_at).toLocaleString('uz-UZ')}</span>
                  </div>
                  {r.status === 'pending' && (
                    <div className="am-req-actions">
                      <button
                        type="button"
                        className="am-approve"
                        disabled={busyId === r.id}
                        onClick={() => approve(r)}
                      >
                        <Check size={15} /> Tasdiqlash
                      </button>
                      <button
                        type="button"
                        className="am-reject"
                        disabled={busyId === r.id}
                        onClick={() => reject(r.id)}
                        title="Rad etish"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'ads' && (
        <div className="am-ads-layout">
          <form className="am-ad-form" onSubmit={addAd}>
            <h3>
              <Plus size={16} /> Yangi Hamkorlik reklamasi
            </h3>
            <label>
              <span>Homiy nomi</span>
              <input value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Masalan: Zamin Tech" maxLength={80} required />
            </label>
            <label>
              <span>Sarlavha</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Reklama sarlavhasi" maxLength={140} required />
            </label>
            <label>
              <span>Tavsif</span>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Qisqa matn..." rows={3} maxLength={600} required />
            </label>
            <div className="am-form-row">
              <label>
                <span>Havola</span>
                <input value={actionUrl} onChange={(e) => setActionUrl(e.target.value)} placeholder="https://..." maxLength={400} required />
              </label>
              <label>
                <span>Tugma matni</span>
                <input value={buttonText} onChange={(e) => setButtonText(e.target.value)} placeholder="Batafsil / O'tish" maxLength={40} />
              </label>
            </div>
            <div className="am-form-media">
              <span>Rasm (ixtiyoriy)</span>
              <MediaPicker allowVideo={false} maxFiles={1} onChange={(f) => setImage(f[0] || '')} hint="Banner rasm tanlang" />
            </div>
            <button type="submit" className="btn-primary am-submit" disabled={saving}>
              <Megaphone size={15} /> {saving ? 'Saqlanmoqda...' : 'Reklamani qo‘shish'}
            </button>
          </form>

          <div className="am-section">
            <h3 className="am-subtitle">Mavjud reklamalar ({ads.length})</h3>
            {ads.length === 0 ? (
              <p className="am-empty muted">Hali reklama qo‘shilmagan.</p>
            ) : (
              <div className="am-list">
                {ads.map((ad) => (
                  <div className={`am-ad${ad.is_active ? ' active' : ''}`} key={ad.id}>
                    {ad.image_url && <img className="am-ad-thumb" src={ad.image_url} alt={ad.title} />}
                    <div className="am-ad-body">
                      <div className="am-req-top">
                        <b>{ad.title}</b>
                        <span className={`am-status ${ad.is_active ? 'approved' : 'pending'}`}>
                          {ad.is_active ? 'Faol' : 'O‘chirilgan'}
                        </span>
                      </div>
                      <span className="muted small">{ad.sponsor_name} • {ad.button_text}</span>
                      <a className="am-ad-link" href={ad.action_url} target="_blank" rel="noreferrer">
                        {ad.action_url} <ExternalLink size={12} />
                      </a>
                      <div className="am-ad-actions">
                        <button type="button" className="am-toggle" onClick={() => toggleAd(ad)}>
                          {ad.is_active ? 'O‘chirib qo‘yish' : 'Yoqish'}
                        </button>
                        <button type="button" className="am-reject" onClick={() => removeAd(ad.id)} title="O‘chirish">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'market' && (
        <section className="am-section">
          <h3 className="am-subtitle">Market e’lonlari ({listings.length})</h3>
          {listings.length === 0 ? (
            <p className="am-empty muted">Hozircha e’lon yo‘q.</p>
          ) : (
            <div className="am-list">
              {listings.map((l) => (
                <div className="am-request" key={l.id}>
                  <div className="am-req-main">
                    <div className="am-req-top">
                      <b>{l.title}</b>
                      {l.is_top && (
                        <span className="am-status approved">
                          <Crown size={12} /> TOP
                        </span>
                      )}
                    </div>
                    <div className="am-req-sub">
                      <span>@{l.seller_username} • {l.location} • {l.price} so‘m</span>
                      <span className="am-req-amount">{l.phone}</span>
                    </div>
                  </div>
                  <button type="button" className="am-reject" onClick={() => removeListing(l.id)} title="O‘chirish">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );

  if (onClose) {
    return createPortal(
      <div
        className="am-overlay"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {body}
      </div>,
      document.body
    );
  }

  return body;
}

export default AdminMonetization;
