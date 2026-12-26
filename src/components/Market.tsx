import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Armchair,
  Check,
  CreditCard,
  Crown,
  ImagePlus,
  MapPin,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MediaPicker } from './MediaPicker';
import {
  MARKET_LISTING_DAYS,
  MARKET_LISTING_PRICE,
  MARKET_TOP_PRICE,
  TOP_PROMO_DAYS,
  TOP_PROMO_PRICE,
  createPaidMarketListing,
  deleteMarketListing,
  fetchMarketListings,
  fetchPaymentRequests,
  fetchVipProfile,
  formatUzs,
  freeTopCredits,
  promoteMarketListing,
  type MarketListing,
  type PaymentRequest,
} from '../lib/monetization';
import { sendTelegramMessage } from '../utils/telegram';
import { SecureCheckoutModal } from './SecureCheckoutModal';
import '../styles/market.css';

const CATEGORIES = ['Umumiy', 'Elektronika', 'Kiyim', 'Uy va jihoz', 'Avtomobil', 'Xizmatlar'];
type Tariff = 'simple' | 'top';
type PayMethod = 'card' | 'telegram';

/** InstaZamin Market & TOP E'lonlar — pullik 7 kunlik e'lonlar va TOP chiqarish. */
export function Market() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const username = user?.username || '';
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [credits, setCredits] = useState(0);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('Barchasi');
  const [formOpen, setFormOpen] = useState(false);
  const [tariff, setTariff] = useState<Tariff>('simple');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('Toshkent');
  const [category, setCategory] = useState('Umumiy');
  const [phone, setPhone] = useState('');
  const [image, setImage] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [promoting, setPromoting] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const load = useCallback(async () => {
    const [all, reqs] = await Promise.all([
      fetchMarketListings().catch(() => [] as MarketListing[]),
      username ? fetchPaymentRequests(username).catch(() => [] as PaymentRequest[]) : Promise.resolve([] as PaymentRequest[]),
    ]);
    setListings(all);
    setRequests(reqs);
    if (username) {
      const p = await fetchVipProfile(username).catch(() => null);
      setCredits(p ? freeTopCredits(username, reqs) : 0);
    }
  }, [username]);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener('iz:monetization-changed', sync);
    return () => window.removeEventListener('iz:monetization-changed', sync);
  }, [load]);

  const openForm = (selected: Tariff = 'simple') => {
    setTariff(selected);
    setFormOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username) return;
    if (!title.trim() || !price.trim() || !phone.trim()) {
      showToast('Sarlavha, narx va telefonni kiriting');
      return;
    }
    setCheckoutOpen(true);
  };

  const handleCheckoutConfirm = async (payload: { receiptNote: string }) => {
    if (!username) return;
    const profile = await fetchVipProfile(username).catch(() => null);
    if (!profile) {
      showToast('Profil topilmadi, ilovaga qayta kiring');
      throw new Error('Profil topilmadi');
    }
    setBusy(true);
    try {
      await createPaidMarketListing(
        {
          seller_id: profile.id,
          seller_username: username,
          title: title.trim(),
          price: price.trim(),
          location: location.trim(),
          category,
          phone: phone.trim(),
          image_url: image || null,
        },
        tariff,
        payload.receiptNote
      );
      const amount = tariff === 'top' ? MARKET_TOP_PRICE : MARKET_LISTING_PRICE;
      void sendTelegramMessage(
        [
          "💳 Yangi to'lov keldi!",
          `Foydalanuvchi: @${username}`,
          `Paket: ${tariff === 'top' ? "TOP e'lon (7 kun)" : "Oddiy e'lon (7 kun)"}`,
          `Summa: ${formatUzs(amount)}`,
          `E'lon: ${title.trim()}`,
          `Izoh: ${payload.receiptNote || '-'}`,
        ].join(String.fromCharCode(10))
      );
      setTitle('');
      setPrice('');
      setPhone('');
      setImage('');
      setFormOpen(false);
      setCheckoutOpen(false);
      showToast(
        `To'lov so'rovi yuborildi (${formatUzs(amount)}). Admin tasdiqlagach e'lon ${MARKET_LISTING_DAYS} kunga faollashadi`,
        'success'
      );
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const promote = async (listing: MarketListing) => {
    if (!username) return;
    setPromoting(listing.id);
    try {
      const mode = await promoteMarketListing(listing, username);
      showToast(
        mode === 'free'
          ? `Bepul TOP huquqi ishlatildi: ${TOP_PROMO_DAYS} kunga TOP ga chiqdi`
          : `TOP chiqarish so'rovi yuborildi (${formatUzs(TOP_PROMO_PRICE)}). Admin tasdiqlagach faollashadi`,
        'success'
      );
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setPromoting(null);
    }
  };

  const remove = async (listing: MarketListing) => {
    try {
      await deleteMarketListing(listing.id);
      showToast("E'lon o'chirildi");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const filtered = listings.filter((l) => {
    const matchesCat = cat === 'Barchasi' || l.category === cat;
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || `${l.title} ${l.location} ${l.seller_username || ''}`.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });
  const topCount = filtered.filter((l) => l.is_top).length;

  return (
    <div className="market-page">
      <header className="market-hero">
        <span className="market-hero-icon">
          <ShoppingBag size={24} color="#fbbf24" />
        </span>
        <div className="market-hero-text">
          <span className="market-eyebrow">
            <Sparkles size={12} /> Royal Luxury Market
          </span>
          <h1>InstaZamin Market &amp; TOP E&apos;lonlar</h1>
          <p>
            Oddiy e&apos;lon 7 kun — {formatUzs(MARKET_LISTING_PRICE)}, TOP e&apos;lon 7 kun eng tepada —{' '}
            {formatUzs(MARKET_TOP_PRICE)}.
          </p>
        </div>
        <button type="button" className="market-new-btn" onClick={() => openForm('simple')}>
          <Plus size={16} /> E&apos;lon joylash
        </button>
      </header>

      {credits > 0 && (
        <div className="market-credits">
          <Crown size={16} color="#fbbf24" />
          <span>
            Biznes Pro: <b>{credits} ta bepul TOP e&apos;lon</b> huquqingiz bor
          </span>
        </div>
      )}

      <div className="market-toolbar">
        <label className="market-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mahsulot, shahar yoki sotuvchi..."
          />
        </label>
        <div className="market-cats">
          {['Barchasi', ...CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={cat === c ? 'active' : ''}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {topCount > 0 && (
        <div className="market-section-label">
          <Crown size={15} color="#fbbf24" /> TOP E&apos;LONLAR
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="market-empty">
          <Armchair size={30} />
          <h3>Hozircha e&apos;lon yo&apos;q</h3>
          <p className="muted">Birinchi bo&apos;lib o&apos;z mahsulotingizni 7 kunga joylang.</p>
          <button type="button" className="market-new-btn" onClick={() => openForm('simple')}>
            <Plus size={16} /> E&apos;lon joylash
          </button>
        </div>
      ) : (
        <div className="market-grid">
          {filtered.map((l) => {
            const isOwner = l.seller_username === username;
            const priceNum = Number(String(l.price || '').replace(/\D/g, ''));
            return (
              <article key={l.id} className={`market-card${l.is_top ? ' top' : ''}`}>
                <div className="market-img">
                  {l.image_url ? (
                    <img src={l.image_url} alt={l.title} />
                  ) : (
                    <span className="market-img-ph">
                      <ShoppingBag size={28} />
                    </span>
                  )}
                  {l.is_top && (
                    <span className="market-top-badge">
                      <Crown size={12} /> TOP E&apos;LON
                    </span>
                  )}
                </div>
                <div className="market-card-body">
                  <div className="market-card-head">
                    <h3>{l.title}</h3>
                    <span className="market-cat">{l.category || 'Umumiy'}</span>
                  </div>
                  <div className="market-price">
                    {priceNum ? `${priceNum.toLocaleString('uz-UZ')} so'm` : l.price || 'Narx kelishiladi'}
                  </div>
                  <div className="market-meta">
                    <span>
                      <MapPin size={13} /> {l.location || "O'zbekiston"}
                    </span>
                    <span>
                      <Tag size={13} /> @{l.seller_username || 'sotuvchi'}
                    </span>
                  </div>
                  {l.phone && (
                    <a className="market-phone" href={`tel:${l.phone.replace(/\s/g, '')}`}>
                      <Phone size={13} /> {l.phone}
                    </a>
                  )}
                  <div className="market-card-foot">
                    {isOwner ? (
                      <>
                        <button
                          type="button"
                          className="market-top-btn"
                          disabled={promoting === l.id || !!l.is_top}
                          onClick={() => promote(l)}
                        >
                          <Crown size={14} />
                          {l.is_top
                            ? "TOP da (7 kun)"
                            : promoting === l.id
                              ? 'Yuborilmoqda...'
                              : credits > 0
                                ? 'Bepul TOP ga chiqarish'
                                : `7 kunga TOP (${formatUzs(TOP_PROMO_PRICE)})`}
                        </button>
                        <button
                          type="button"
                          className="market-del-btn"
                          title="E'lonni o'chirish"
                          onClick={() => remove(l)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <span className="market-date muted small">
                        {new Date(l.created_at).toLocaleDateString('uz-UZ')}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formOpen && (
        <div
          className="market-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <form className="market-form" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
            <div className="market-form-head">
              <div>
                <span className="muted small">7 kunlik pullik e&apos;lon</span>
                <h3>Yangi e&apos;lon joylash</h3>
              </div>
              <button type="button" className="market-close" onClick={() => setFormOpen(false)} aria-label="Yopish">
                <X size={18} />
              </button>
            </div>

            <div className="market-tariffs">
              <button
                type="button"
                className={`market-tariff${tariff === 'simple' ? ' active' : ''}`}
                onClick={() => setTariff('simple')}
              >
                <span className="market-tariff-head">
                  <ShoppingBag size={15} /> Oddiy e&apos;lon
                </span>
                <b>{formatUzs(MARKET_LISTING_PRICE)}</b>
                <span className="muted small">7 kun lenta va qidiruvda</span>
              </button>
              <button
                type="button"
                className={`market-tariff top${tariff === 'top' ? ' active' : ''}`}
                onClick={() => setTariff('top')}
              >
                <span className="market-tariff-head">
                  <Crown size={15} /> TOP e&apos;lon
                </span>
                <b>{formatUzs(MARKET_TOP_PRICE)}</b>
                <span className="muted small">7 kun eng tepada + oltin nishon</span>
              </button>
            </div>

            <label>
              <span>Mahsulot nomi</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: iPhone 15 Pro"
                maxLength={120}
                required
              />
            </label>
            <div className="market-form-row">
              <label>
                <span>Narxi (so&apos;mda)</span>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d\s]/g, ''))}
                  placeholder="9 500 000"
                  maxLength={20}
                  required
                />
              </label>
              <label>
                <span>Shahar / viloyat</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Toshkent"
                  maxLength={80}
                  required
                />
              </label>
            </div>
            <div className="market-form-row">
              <label>
                <span>Telefon raqami</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  maxLength={30}
                  required
                />
              </label>
              <label>
                <span>Toifa</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="market-form-media">
              <span className="market-form-label">
                <ImagePlus size={14} /> Rasm (ixtiyoriy)
              </span>
              <MediaPicker
                allowVideo={false}
                maxFiles={1}
                onChange={(files) => setImage(files[0] || '')}
                hint="Rasm tanlash uchun bosing"
              />
            </div>

            <div className="market-form-foot">
              <span className="muted small">
                <Check size={13} /> {formatUzs(tariff === 'top' ? MARKET_TOP_PRICE : MARKET_LISTING_PRICE)} · {tariff === 'top' ? "TOP e'lon (7 kun)" : "Oddiy e'lon (7 kun)"}
              </span>
              <button type="submit" className="btn-primary" disabled={busy}>
                <CreditCard size={15} /> {busy ? 'Yuborilmoqda...' : "Davom etish — Secure Checkout"}
              </button>
            </div>
          </form>
        </div>
      )}

      {checkoutOpen && (
        <SecureCheckoutModal
          order={{
            title: tariff === 'top' ? "TOP e'lon (7 kun)" : "Oddiy e'lon (7 kun)",
            subtitle: title.trim() ? `E'lon: ${title.trim()}` : "Yangi market e'loni",
            subtotal: tariff === 'top' ? MARKET_TOP_PRICE : MARKET_LISTING_PRICE,
            discountLabel: 'Chegirma / bonus',
            discountAmount: 0,
            total: tariff === 'top' ? MARKET_TOP_PRICE : MARKET_LISTING_PRICE,
            note: "To'lovdan so'ng so'rov admin tasdiqlashiga yuboriladi.",
          }}
          onClose={() => setCheckoutOpen(false)}
          onConfirm={handleCheckoutConfirm}
        />
      )}
    </div>
  );
}

export default Market;