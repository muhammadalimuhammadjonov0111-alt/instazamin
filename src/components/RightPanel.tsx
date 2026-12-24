import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';
import { FrameRing } from './FrameRing';
import { useFrames } from '../lib/useFrames';
import { useLang } from '../lib/useLanguage';
import { QuestCard } from './QuestCard';
import { NewYearGift } from './NewYearGift';
import { ChannelButton } from './ChannelButton';
import { fetchProfiles, fetchFollowingList, toggleCloudFollow, type CloudProfile } from '../lib/cloud';
import '../styles/right-panel.css';

/** O'ng panel: mini profil + "Siz uchun tavsiyalar". */
export function RightPanel() {
  const { user } = useAuth();
  const [people, setPeople] = useState<CloudProfile[]>([]);
  const { equipped } = useFrames();
  const { t } = useLang();
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  // Tavsiyalar — faqat Supabase profiles jadvalidagi HAQIQIY foydalanuvchilar
  // (demo akkauntlar fetchProfiles ichida filtrlanadi) + rasmiy @instazamin.
  useEffect(() => {
    let alive = true;
    fetchProfiles()
      .then(async (list) => {
        if (!alive) return;
        const others = list.filter((p) => p.username !== user?.username);
        // Rasmiy akkaunt doim birinchi qatorda turadi.
        others.sort((a, b) => Number(b.username === 'instazamin') - Number(a.username === 'instazamin'));
        setPeople(others.slice(0, 5));
        const fl = await fetchFollowingList(user?.username || '');
        if (alive) setFollowing(Object.fromEntries(fl.map((u) => [u, true])));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.username]);

  const toggle = async (username: string) => {
    const me = user?.username || '';
    if (!me || busy[username]) return;
    const prev = !!following[username];
    setBusy((b) => ({ ...b, [username]: true }));
    setFollowing((f) => ({ ...f, [username]: !prev }));
    try {
      const res = await toggleCloudFollow(username, me);
      setFollowing((f) => ({ ...f, [username]: res.following }));
    } catch {
      setFollowing((f) => ({ ...f, [username]: prev }));
    } finally {
      setBusy((b) => ({ ...b, [username]: false }));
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
        {people.length === 0 && <p className="rp-empty muted small">Hozircha tavsiyalar yo&apos;q</p>}
        {people.map((p) => (
          <div className="rp-person" key={p.username}>
            <Link to={`/profile/${p.username}`}>
              <Avatar user={{ username: p.username, avatar: p.avatar_url || '' }} size="sm" />
            </Link>
            <div className="rp-person-info">
              <Link className="rp-username" to={`/profile/${p.username}`}>
                {p.username}
                {p.is_verified ? <VerifiedBadge size={11} /> : null}
              </Link>
              <span>{p.full_name || 'InstaZamin foydalanuvchisi'}</span>
            </div>
            <button
              type="button"
              className={`rp-follow${following[p.username] ? ' following' : ''}`}
              disabled={!!busy[p.username]}
              onClick={() => toggle(p.username)}
            >
              {following[p.username] ? t('rp.following') : t('rp.follow')}
            </button>
          </div>
        ))}
      </div>

      <NewYearGift />

      <QuestCard />

      {/* Rasmiy Telegram kanali — ko'k-oltin shisha tugma */}
      <ChannelButton />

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
