import { useEffect, useState } from 'react';
import {
  BarChart3,
  ChevronRight,
  Eye,
  Heart,
  Play,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../lib/useLanguage';
import { Modal } from './Modal';
import '../styles/profile-dashboard.css';

interface Insights {
  views: number;
  visits: number;
  followers: number;
  posts: number;
  likes: number;
  comments: number;
  topPosts: {
    id: number;
    caption: string;
    kind: string;
    likes: number;
    comments: number;
    thumb: string | null;
    thumb_type: string | null;
  }[];
  growth: { label: string; value: number }[];
}

/** Profildagi "Professional Dashboard" kartochkasi va statistika oynasi. */
export function ProfileDashboard({ username }: { username: string }) {
  const [data, setData] = useState<Insights | null>(null);
  const [open, setOpen] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    api<Insights>(`/users/${encodeURIComponent(username)}/insights`)
      .then(setData)
      .catch(() => {});
  }, [username]);

  if (!data) return null;

  // API qismiy javob bersa ham yiqilmaymiz
  const growth = Array.isArray(data.growth) ? data.growth : [];
  const topPosts = Array.isArray(data.topPosts) ? data.topPosts : [];
  const views = Number(data.views || 0);
  const visits = Number(data.visits || 0);
  const followers = Number(data.followers || 0);
  const max = Math.max(...growth.map((g) => Number(g.value) || 0), 1);
  const points = growth
    .map((g, i) => `${(i / Math.max(1, growth.length - 1)) * 300},${80 - ((Number(g.value) || 0) / max) * 68}`)
    .join(' ');

  return (
    <>
      <button type="button" className="dash-profile-card" onClick={() => setOpen(true)}>
        <span className="dp-icon">
          <BarChart3 />
        </span>
        <span className="dp-text">
          <b>{t('profile.dashboard')}</b>
          <span>{t('profile.dashSub')} +{views.toLocaleString()} {t('profile.reach')}</span>
        </span>
        <ChevronRight />
      </button>

      {open && (
        <Modal onClose={() => setOpen(false)} className="dash-modal">
          <header className="dash-modal-head">
            <span className="dp-icon">
              <BarChart3 />
            </span>
            <div className="dash-modal-title">
              <h3>Professional Dashboard</h3>
              <p className="muted small">{t('profile.dashSub')}</p>
            </div>
            <button type="button" className="dash-close" onClick={() => setOpen(false)} aria-label="Yopish">
              <X />
            </button>
          </header>

          <div className="dash-tiles">
            <div className="dash-tile">
              <Eye />
              <b>{views.toLocaleString()}</b>
              <span>{t('dash.views')}</span>
            </div>
            <div className="dash-tile">
              <UserRound />
              <b>{visits.toLocaleString()}</b>
              <span>{t('dash.visits')}</span>
            </div>
            <div className="dash-tile">
              <Users />
              <b>{followers.toLocaleString()}</b>
              <span>{t('dash.followers')}</span>
            </div>
          </div>

          <section className="dash-chart-block">
            <div className="dash-block-head">
              <b>{t('dash.growth')}</b>
              <span className="muted small">so&apos;nggi 7 kun</span>
            </div>
            <svg viewBox="0 0 300 90" className="dash-spark" preserveAspectRatio="none">
              <defs>
                <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e1306c" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#e1306c" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points={`0,90 ${points} 300,90`} fill="url(#dashFill)" />
              <polyline
                points={points}
                fill="none"
                stroke="#e1306c"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            <div className="dash-days">
              {growth.map((g, i) => (
                <span key={`${g.label}-${i}`}>{g.label}</span>
              ))}
            </div>
          </section>

          <section className="dash-top">
            <div className="dash-block-head">
              <b>{t('dash.topPosts')}</b>
            </div>
            {topPosts.map((p, i) => (
              <div className="dash-top-item" key={p.id}>
                <span className="dash-top-rank">{i + 1}</span>
                <span className="dash-top-thumb">
                  {p.thumb && p.thumb_type !== 'video' ? <img src={p.thumb} alt="" /> : <Play />}
                </span>
                <div className="dash-top-info">
                  <b>{p.caption || 'Izohsiz'}</b>
                  <span className="muted small">{p.kind === 'reel' ? 'Reel' : 'Post'}</span>
                </div>
                <span className="dash-top-likes">
                  <Heart fill="currentColor" /> {p.likes}
                </span>
              </div>
            ))}
            {topPosts.length === 0 && <p className="muted small">Hali post yo&apos;q</p>}
          </section>
        </Modal>
      )}
    </>
  );
}
