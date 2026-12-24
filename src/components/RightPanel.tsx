import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';
import { FrameRing } from './FrameRing';
import { useFrames } from '../lib/useFrames';
import { useLang } from '../lib/useLanguage';
import { QuestCard } from './QuestCard';
import { NewYearGift } from './NewYearGift';
import '../styles/right-panel.css';

/** O'ng panelda doim ko'rinib turadigan o'zbekcha profillar. */
const FEATURED = ['tashkent_vibe', 'sardor.dev', 'madina_travel', 'samarkand_uz', 'uzb_cars'];

/** O'ng panel: mini profil + "Siz uchun tavsiyalar". */
export function RightPanel() {
  const { user } = useAuth();
  const [people, setPeople] = useState<User[]>([]);
  const { equipped } = useFrames();
  const { t } = useLang();
  const [following, setFollowing] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let alive = true;
    Promise.all(
      FEATURED.map((username) =>
        api<{ user: User; isFollowing: boolean }>(`/users/${encodeURIComponent(username)}`).catch(() => null)
      )
    ).then((rows) => {
      if (!alive) return;
      // user maydoni bo'lmagan javoblar ham bo'lishi mumkin - faqat haqiqiy foydalanuvchilarni olamiz
      const valid = rows.filter(
        (r): r is { user: User; isFollowing: boolean } => !!r && !!r.user
      );
      setPeople(valid.map((r) => r.user));
      setFollowing(Object.fromEntries(valid.map((r) => [r.user.id, r.isFollowing])));
    });
    return () => {
      alive = false;
    };
  }, []);

  const toggle = async (id: number) => {
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      const data = await api<{ following: boolean }>(`/users/${id}/follow`, { method: 'POST' });
      setFollowing((f) => ({ ...f, [id]: data.following }));
    } catch {
      /* jim */
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  };

  if (!user) return null;

  return (
    <aside className="right-panel">
      <div className="rp-me">
        <Link to="/profile" aria-label="Profil">
          <FrameRing frame={equipped}>
            <Avatar user={user} size="md" />
          </FrameRing>
        </Link>
        <div className="rp-me-text">
          <b>
            <Link to="/profile">{user?.username}</Link>
            {user?.is_verified ? <VerifiedBadge size={11} /> : null}
          </b>
          <span>{user?.name || 'InstaZamin foydalanuvchisi'}</span>
        </div>
        <Link to="/settings" className="rp-switch">
          {t('rp.switch')}
        </Link>
      </div>

      <div className="rp-suggestions">
        <div className="rp-head">
          <b>{t('rp.forYou')}</b>
          <Link to="/explore">{t('rp.seeAll')}</Link>
        </div>
        {people.filter(Boolean).map((u) => (
          <div className="rp-person" key={u?.id}>
            <Link to={`/profile/${u?.username || 'foydalanuvchi'}`}>
              <Avatar user={u} size="sm" />
            </Link>
            <div className="rp-person-info">
              <Link className="rp-username" to={`/profile/${u?.username}`}>
                {u?.username}
                {u?.is_verified ? <VerifiedBadge size={11} /> : null}
              </Link>
              <span>{u?.name || 'Tavsiya etiladi'}</span>
            </div>
            <button
              type="button"
              className={`rp-follow${following[u.id] ? ' following' : ''}`}
              disabled={!!busy[u.id]}
              onClick={() => toggle(u.id)}
            >
              {following[u.id] ? t('rp.following') : t('rp.follow')}
            </button>
          </div>
        ))}
      </div>

      <NewYearGift />

      <QuestCard />

      <div className="rp-footer">
        <nav>
          <a href="#about">{t('footer.about')}</a>
          <a href="#help">{t('footer.help')}</a>
          <a href="#privacy">{t('footer.privacy')}</a>
          <a href="#terms">{t('footer.terms')}</a>
        </nav>
        <p>© 2027 INSTAZAMIN</p>
      </div>
    </aside>
  );
}
