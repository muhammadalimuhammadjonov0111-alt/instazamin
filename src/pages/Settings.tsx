import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Crown, Database, LifeBuoy, Search, Send, ShoppingBag, Sparkles, Star, Sun, Zap } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Post } from '../types';
import '../styles/settings.css';

import { THEMES, normalizeTheme } from '../lib/themes';
import { redeemPromo } from '../lib/usePromo';
import { useMillionaire } from '../lib/useMillionaire';
import { WishButton } from '../components/WishTicket';
import { MillionGoal } from '../components/MillionGoal';
import { INTERESTS, useInterests } from '../lib/useInterests';
import { InterestPicker } from '../components/InterestPicker';
import { InstallApp } from '../components/InstallApp';
import { SnowToggle } from '../components/NewYearSnow';
import { useCloseFriends } from '../lib/useCloseFriends';
import { fetchProfiles, type CloudProfile } from '../lib/cloud';
import { StarfieldToggle } from '../components/StarfieldToggle';
import { RoomCreator } from '../components/RoomCreator';
import { ChannelButton } from '../components/ChannelButton';
import { NotificationSettings } from '../components/NotificationSettings';

import { MoodPicker } from '../components/MoodPicker';
import { WalletRow } from '../components/WalletRow';
import { Avatar } from '../components/Avatar';
import type { User } from '../types';
import { LANGS } from '../data/translations';
import { useLang } from '../lib/useLanguage';
import { setPref, usePrefs } from '../lib/usePrefs';
import { lockNow, setPin, usePin } from '../lib/usePin';

function storageBytes(): number {
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || '';
    total += key.length + (localStorage.getItem(key)?.length || 0);
  }
  return total * 2;
}

function formatBytes(n: number): string {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(2) + ' MB';
}

const CACHE_PREFIXES = ['instazamin_recent', 'instazamin_video_rewards_', 'instazamin_admin_'];

function clearCaches() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || '';
    if (CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) keys.push(key);
  }
  keys.forEach((key) => localStorage.removeItem(key));
}

const THEME_ICONS: Record<string, typeof Sun> = { cosmic: Sparkles, gold: Crown, cyber: Zap, light: Sun };

interface SupportTicket {
  id: number;
  subject: string;
  text: string;
  status: string;
  admin_reply: string;
  created_at: string;
  answered_at: string | null;
}

/** Sozlamalar: ko'rinish, hisob, arxiv. */
export default function Settings() {
  const { user, logout, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => normalizeTheme(localStorage.getItem('theme')));
  const [archive, setArchive] = useState<Post[]>([]);
  const [tSubject, setTSubject] = useState('');
  const [tText, setTText] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [promo, setPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const millionaire = useMillionaire();
  const { selected: interestKeys } = useInterests();
  const [interestOpen, setInterestOpen] = useState(false);
  const [cloudUsers, setCloudUsers] = useState<CloudProfile[]>([]);
  const { friends: closeFriends, toggle: toggleCloseFriend } = useCloseFriends();
  const { lang, setLang, t } = useLang();
  const [langQuery, setLangQuery] = useState('');
  const prefs = usePrefs();
  const visibleLangs = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return LANGS;
    return LANGS.filter((l) => l.label.toLowerCase().includes(q) || l.native.toLowerCase().includes(q));
  }, [langQuery]);
  const { pin } = usePin();
  const [pinInput, setPinInput] = useState('');
  const [blocked, setBlocked] = useState<User[]>([]);
  const [storageSize, setStorageSize] = useState(storageBytes);
  const [isPrivate, setIsPrivate] = useState(!!user?.is_private);
  const [showOnline, setShowOnline] = useState(user?.show_online !== false);

  useEffect(() => {
    api<{ posts: Post[] }>('/archive')
      .then((d) => setArchive(Array.isArray(d?.posts) ? d.posts : []))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
    api<{ tickets: SupportTicket[] }>('/tickets')
      .then((d) => setTickets(Array.isArray(d?.tickets) ? d.tickets : []))
      .catch(() => {});
    fetchProfiles()
      .then((list) => setCloudUsers(Array.isArray(list) ? list : []))
      .catch(() => {});
    api<{ users: User[] }>('/blocks')
      .then((d) => setBlocked(Array.isArray(d?.users) ? d.users : []))
      .catch(() => {});
  }, [showToast]);

  const applyPromo = (e: FormEvent) => {
    e.preventDefault();
    if (!promo.trim()) return;
    const result = redeemPromo(promo);
    setPromoMsg({ ok: result.ok, text: result.message });
    showToast(result.message, result.ok ? 'success' : 'error');
    if (result.ok) setPromo('');
  };

  const sendTicket = async (e: FormEvent) => {
    e.preventDefault();
    setSendingTicket(true);
    try {
      await api('/tickets', { method: 'POST', body: { subject: tSubject, text: tText } });
      setTSubject('');
      setTText('');
      showToast('Murojaat yuborildi');
      const d = await api<{ tickets: SupportTicket[] }>('/tickets');
      setTickets(Array.isArray(d?.tickets) ? d.tickets : []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setSendingTicket(false);
    }
  };

  const changeTheme = (t: string) => {
    setTheme(t);
    localStorage.setItem('theme', t);
    document.body.dataset.theme = t;
  };

  const unarchive = async (id: number) => {
    try {
      await api(`/posts/${id}/archive`, { method: 'POST' });
      setArchive((ps) => ps.filter((p) => p.id !== id));
      showToast('Arxivdan qaytarildi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const savePrivacy = async (patch: { isPrivate?: boolean; showOnline?: boolean }) => {
    try {
      const d = await api<{ user: User }>('/me/privacy', { method: 'PUT', body: patch });
      if (d.user) setUser(d.user);
      showToast('Maxfiylik sozlamasi saqlandi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const togglePrivate = () => {
    const next = !isPrivate;
    setIsPrivate(next);
    savePrivacy({ isPrivate: next });
  };
  const toggleOnline = () => {
    const next = !showOnline;
    setShowOnline(next);
    savePrivacy({ showOnline: next });
  };
  const savePin = () => {
    setPin(pinInput);
    setPinInput('');
    showToast(pin ? 'PIN yangilandi' : "PIN o'rnatildi", 'success');
  };
  const unblock = async (id: number) => {
    try {
      await api('/blocks/' + id, { method: 'DELETE' });
      setBlocked((list) => list.filter((u) => u.id !== id));
      showToast('Blokdan chiqarildi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };
  const clearStorage = () => {
    clearCaches();
    setStorageSize(storageBytes());
    showToast(t('storage.cleared'), 'success');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <>
      <h2 className="page-title">{t('settings.title')}</h2>

      <div className="settings-tabs" aria-label="Sozlamalar bo'limlari">
        {([
          ['sec-profile', 'Profil va Akkaunt'],
          ['sec-language', 'Ilova tili'],
          ['sec-appearance', "Ko'rinish"],
          ['sec-live', 'Jonli Xona'],
          ['sec-notifications', 'Xabarnomalar va Ilova'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="settings-tab"
            onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="settings-section" id="sec-profile">
        <p className="settings-section-title"><span className="settings-section-num">1</span> Profil va Akkaunt</p>
        <div className="card settings-card">
          <h3>Profil sozlamalari</h3>
          <p className="muted small">Profilingizni ko‘ring, tahrirlang va shaxsiy ma’lumotlaringizni yangilang.</p>
          <div className="settings-row">
            <div className="settings-row-info">
              <b>Profil sahifasi</b>
              <p className="muted small">Avatar, bio, ism va boshqa ma’lumotlar</p>
            </div>
            <Link className="btn-primary" to="/profile">Profilga o‘tish</Link>
          </div>
        </div>
      </div>

      <div className="settings-section" id="sec-language">
        <p className="settings-section-title"><span className="settings-section-num">2</span> Ilova tili</p>
        <div className="card settings-card lang-preferences">
          <div className="lang-pref-head">
            <div>
              <h3>{t('settings.language')}</h3>
              <p className="muted small lang-pref-desc">{t('settings.languageDesc')}</p>
            </div>
          </div>

          <label className="lang-search" aria-label="Til qidirish">
            <Search size={17} />
            <input
              value={langQuery}
              onChange={(e) => setLangQuery(e.target.value)}
              placeholder="Qidirish"
            />
          </label>

          <div className="lang-list" role="radiogroup" aria-label="Ilova tili">
            {visibleLangs.map((l) => {
              const active = lang === l.key;
              return (
                <button
                  key={l.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={'lang-row' + (active ? ' active' : '')}
                  onClick={() => setLang(l.key)}
                >
                  <span className="lang-row-label">{l.native}</span>
                  <span className={'lang-radio' + (active ? ' checked' : '')} aria-hidden="true">
                    {active && <Check size={13} />}
                  </span>
                </button>
              );
            })}
            {visibleLangs.length === 0 && <p className="muted small lang-empty">Til topilmadi</p>}
          </div>
        </div>
      </div>

      <div className="settings-section" id="sec-live">
        <p className="settings-section-title"><span className="settings-section-num">4</span> Jonli xona ochish</p>
        {/* Jonli xona ochish — telefon / Telegram tasdiqlash kodi orqali */}
        <RoomCreator />
      </div>

      <div className="settings-section" id="sec-notifications">
        <p className="settings-section-title"><span className="settings-section-num">5</span> Bildirishnomalar va Ilova</p>
        {/* Bildirishnomalar — ruxsat berish, holat va sinov xabari */}
        <NotificationSettings />
        <div className="card settings-card">
          <h3>Ilova</h3>
          <p className="muted small">
            InstaZamin&apos;ni telefoningizga o&apos;rnating - manzil qatorisiz ilovadek ishlaydi.
          </p>
          <InstallApp />
        </div>
      </div>

      <div className="card settings-card">
        <h3>VIP &amp; Verified</h3>
        <p className="muted small">
          Rasmiy ko‘k tasdiqlash galochkasi, Oltin VIP maqomi va Biznes Pro tariflari.
        </p>
        <div className="settings-row">
          <div className="settings-row-info">
            <b><Crown size={15} color="#fbbf24" /> VIP &amp; Verified do‘koni</b>
            <p className="muted small">Tarif tanlang va to‘lov so‘rovini yuboring</p>
          </div>
          <Link className="btn-primary" to="/vip">Ochish</Link>
        </div>
        <div className="settings-row">
          <div className="settings-row-info">
            <b><ShoppingBag size={15} color="#fbbf24" /> Bozor (Market)</b>
            <p className="muted small">Bepul e’lonlar va TOP chiqarish</p>
          </div>
          <Link className="btn-outline" to="/market">Bozorga o‘tish</Link>
        </div>
        {user?.username?.toLowerCase() === 'admin' && (
          <div className="settings-row">
            <div className="settings-row-info">
              <b>Monetizatsiya Boshqaruvi</b>
              <p className="muted small">To‘lov so‘rovlari va Hamkorlik reklamalari</p>
            </div>
            <Link className="btn-outline" to="/admin/monetization">Boshqarish</Link>
          </div>
        )}
      </div>

      <div className="card settings-card" id="sec-appearance">
        <h3>{t('settings.appearance')}</h3>
        <div className="settings-row">
          <div className="settings-row-info">
            <b>Qor yog&apos;ishi</b>
            <p className="muted small">Mayin bayram qor parchalari</p>
          </div>
          <SnowToggle />
        </div>
        <div className="theme-toggle theme-toggle-4">
          {THEMES.map((t) => {
            const Icon = THEME_ICONS[t.key] ?? Sparkles;
            return (
              <button
                key={t.key}
                type="button"
                className={`theme-btn${theme === t.key ? ' active' : ''}`}
                onClick={() => changeTheme(t.key)}
              >
                <span className="theme-dot" style={{ background: t.swatch }} />
                <Icon /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card settings-card">
        <h3>Hisob</h3>
        <p className="muted">{user?.username}</p>
        <div className="settings-actions">
          <Link className="btn-outline" to="/profile">
            Profilni tahrirlash
          </Link>
          <button type="button" className="btn-outline" onClick={handleLogout}>
            Chiqish
          </button>
        </div>
      </div>

      <div className="card settings-card">
        <h3>{t('settings.privacy')}</h3>
        <div className="settings-row">
          <div className="settings-row-info">
            <b>{t('privacy.private')}</b>
            <p className="muted small">{t('privacy.privateDesc')}</p>
          </div>
          <button type="button" className={'mini-switch' + (isPrivate ? ' on' : '')} role="switch" aria-checked={isPrivate} onClick={togglePrivate}>
            <i />
          </button>
        </div>
        <div className="settings-row">
          <div className="settings-row-info">
            <b>{t('privacy.online')}</b>
            <p className="muted small">{t('privacy.onlineDesc')}</p>
          </div>
          <button type="button" className={'mini-switch' + (showOnline ? ' on' : '')} role="switch" aria-checked={showOnline} onClick={toggleOnline}>
            <i />
          </button>
        </div>
        <div className="pin-setup">
          <div className="settings-row-info">
            <b>{t('privacy.pin')}</b>
            <p className="muted small">{pin ? "PIN o'rnatilgan - ilova qulflanadi" : t('privacy.pinDesc')}</p>
          </div>
          <div className="pin-set-row">
            <input
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="0000"
              inputMode="numeric"
              maxLength={4}
              aria-label="PIN-kod"
            />
            <button type="button" className="btn-primary" disabled={pinInput.length !== 4} onClick={savePin}>
              {pin ? 'Yangilash' : "O'rnatish"}
            </button>
          </div>
          {pin && (
            <div className="pin-actions">
              <button type="button" className="btn-outline" onClick={() => lockNow()}>
                Hozir bloklash
              </button>
              <button
                type="button"
                className="btn-outline danger"
                onClick={() => {
                  setPin('');
                  showToast('PIN olib tashlandi', 'success');
                }}
              >
                PINni olib tashlash
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card settings-card">
        <h3>{t('settings.notifications')}</h3>
        {([
          ['notifLikes', 'notif.likes'],
          ['notifComments', 'notif.comments'],
          ['notifMessages', 'notif.messages'],
          ['notifCoins', 'notif.coins'],
        ] as const).map(([key, label]) => (
          <div className="settings-row" key={key}>
            <span className="settings-row-info">
              <b>{t(label)}</b>
            </span>
            <button type="button" className={'mini-switch' + (prefs[key] ? ' on' : '')} role="switch" aria-checked={prefs[key]} onClick={() => setPref(key, !prefs[key])}>
              <i />
            </button>
          </div>
        ))}
      </div>

      <div className="card settings-card">
        <h3>{t('settings.media')}</h3>
        {([
          ['autoplay', 'media.autoplay'],
          ['dataSaver', 'media.dataSaver'],
        ] as const).map(([key, label]) => (
          <div className="settings-row" key={key}>
            <span className="settings-row-info">
              <b>{t(label)}</b>
            </span>
            <button type="button" className={'mini-switch' + (prefs[key] ? ' on' : '')} role="switch" aria-checked={prefs[key]} onClick={() => setPref(key, !prefs[key])}>
              <i />
            </button>
          </div>
        ))}
      </div>

      <div className="card settings-card">
        <h3>{t('settings.blocked')}</h3>
        {blocked.length > 0 ? (
          blocked.map((u) => (
            <div className="blocked-row" key={u.id}>
              <Avatar user={u} size="sm" />
              <div className="blocked-info">
                <b>{u.username}</b>
                <span className="muted small">{u.name}</span>
              </div>
              <button type="button" className="btn-outline" onClick={() => unblock(u.id)}>
                {t('blocked.unblock')}
              </button>
            </div>
          ))
        ) : (
          <p className="muted small">{t('blocked.empty')}</p>
        )}
      </div>

      <div className="card settings-card">
        <h3>{t('settings.storage')}</h3>
        <div className="storage-meter">
          <i style={{ width: Math.min(100, (storageSize / (5 * 1024 * 1024)) * 100) + '%' }} />
        </div>
        <p className="muted small">
          {t('storage.used')}: <b>{formatBytes(storageSize)}</b>
        </p>
        <button type="button" className="btn-outline" onClick={clearStorage}>
          <Database /> {t('storage.clear')}
        </button>
      </div>

      <div className="card settings-card">
        <h3>Arxiv</h3>
        {archive.length > 0 ? (
          archive.map((p) => (
            <div className="archive-row" key={p.id}>
              <img src={p.media[0]?.url ?? ''} alt="post" />
              <span className="archive-caption">{(p.caption || 'Post').slice(0, 40)}</span>
              <button type="button" className="btn-outline" onClick={() => unarchive(p.id)}>
                Qaytarish
              </button>
            </div>
          ))
        ) : (
          <p className="muted">Arxiv bo'sh</p>
        )}
      </div>

      <div className="card settings-card">
        <h3>Yaqin do&apos;stlar</h3>
        <p className="muted small">Yashil yulduzcha bilan belgilang - ularning storylari yashil halqada ko'rinadi.</p>
        <div className="close-friends-list">
          {cloudUsers.map((u) => {
            const isClose = closeFriends.includes(u.username);
            return (
              <button
                key={u.username}
                type="button"
                className={'cf-row' + (isClose ? ' on' : '')}
                onClick={() => toggleCloseFriend(u.username)}
              >
                <Avatar user={{ username: u.username, avatar: u.avatar_url || '' }} size="sm" />
                <span className="cf-name">{u.username}</span>
                <Star className="cf-star" fill={isClose ? 'currentColor' : 'none'} />
              </button>
            );
          })}
          {cloudUsers.length === 0 && <p className="muted small">Foydalanuvchilar yuklanmoqda...</p>}
        </div>
      </div>

      <div className="card settings-card">
        <h3>Atmosfera va Kayfiyat</h3>
        <div className="settings-row">
          <div className="settings-row-info">
            <b>Yulduzli tun</b>
            <p className="muted small">Fonda yulduzlar va kometalar animatsiyasi</p>
          </div>
          <StarfieldToggle />
        </div>
        <div className="settings-row">
          <div className="settings-row-info">
            <b>Status / Kayfiyat</b>
            <p className="muted small">Profil va postlaringizda holat sifatida ko&apos;rinadi</p>
          </div>
          <MoodPicker />
        </div>
      </div>

      <div className="card settings-card">
        <h3>ZaminCoin va O&apos;yin</h3>
        <p className="muted small">Balans, ramkalar do&apos;koni va mini-o&apos;yin.</p>
        <WalletRow />
      </div>

      <div className="card settings-card">
        <h3>Qiziqishlar</h3>
        <p className="muted small">Sizga mos videolar shu tanlovlar asosida chiqadi.</p>
        <div className="settings-interests">
          {INTERESTS.filter((i) => interestKeys.includes(i.key)).map((i) => (
            <span className="settings-interest" key={i.key}>
              <i.Icon /> {i.label}
            </span>
          ))}
          {interestKeys.length === 0 && <span className="muted small">Hali tanlanmagan</span>}
        </div>
        <button type="button" className="btn-outline" onClick={() => setInterestOpen(true)}>
          O&apos;zgartirish
        </button>
        {interestOpen && <InterestPicker initial={interestKeys} onClose={() => setInterestOpen(false)} />}
      </div>

      <div className="card settings-card">
        <h3>Promo-kod</h3>
        <p className="muted small">Kodingiz bo'lsa kiriting va ZaminCoin oling.</p>
        <form className="promo-form" onSubmit={applyPromo}>
          <input
            value={promo}
            onChange={(e) => setPromo(e.target.value.toUpperCase())}
            placeholder="Masalan: ZAMIN2026"
            maxLength={30}
          />
          <button className="btn-primary" type="submit" disabled={!promo.trim()}>
            Qo'llash
          </button>
        </form>
        {promoMsg && <p className={`promo-msg ${promoMsg.ok ? 'ok' : 'bad'}`}>{promoMsg.text}</p>}
      </div>

      <div className="card settings-card millioner-card">
        <h3>ZaminCoin va Mukofotlar</h3>
        <MillionGoal />
        {millionaire ? (
          <>
            <p className="muted small">
              Siz Zamin Millionersiz - saytga 1 ta g'oya buyurtma qilish huquqingiz bor.
            </p>
            <WishButton className="btn-primary" label="G'oyani buyurtma qilish" />
          </>
        ) : (
          <p className="muted small">
            1,000,000 ZaminCoin yig'ib Zamin Millioner maqomiga erishing.
          </p>
        )}
      </div>

      <div className="card settings-card">
        <h3>Adminga murojaat</h3>
        <p className="muted small">Muammo yoki savolingiz bo'lsa yozing - admin javob beradi.</p>
        <form className="ticket-form" onSubmit={sendTicket}>
          <input
            value={tSubject}
            onChange={(e) => setTSubject(e.target.value)}
            placeholder="Mavzu"
            maxLength={120}
            required
          />
          <textarea
            value={tText}
            onChange={(e) => setTText(e.target.value)}
            placeholder="Muammoni batafsil yozing..."
            maxLength={2000}
            rows={3}
            required
          />
          <button className="btn-primary ticket-send" type="submit" disabled={sendingTicket || !tSubject.trim() || !tText.trim()}>
            <Send /> {sendingTicket ? 'Yuborilmoqda...' : 'Yuborish'}
          </button>
        </form>
        {tickets.length > 0 && (
          <div className="ticket-list">
            {tickets.map((t) => (
              <div className="ticket-item" key={t.id}>
                <div className="ticket-main">
                  <b>
                    <LifeBuoy /> {t.subject}
                  </b>
                  <span className={`ticket-status ${t.status}`}>
                    {t.status === 'open' ? 'Kutilmoqda' : 'Javob berilgan'}
                  </span>
                </div>
                <p className="muted small">{t.text}</p>
                {t.admin_reply && (
                  <div className="ticket-reply">
                    <b>Admin javobi:</b> {t.admin_reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card settings-card">
        <h3>Tez kunda</h3>
        <p className="muted">Maxfiy akkaunt, bloklangan foydalanuvchilar, akkauntlar orasida almashish.</p>
      </div>

      {/* Telegram kanal + bot — ikkita shisha tugma */}
      <div className="card settings-card">
        <h3>Telegram havolalari</h3>
        <p className="muted small">Rasmiy kanal va bot — bir bosishda ochiladi.</p>
        <ChannelButton />
      </div>
    </>
  );
}
