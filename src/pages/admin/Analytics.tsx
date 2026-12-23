import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, RefreshCw, TriangleAlert, Users } from 'lucide-react';
import { api } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { RoleBadge } from '../../components/RoleBadge';
import { Skeleton } from '../../components/Skeleton';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import '../../styles/admin-common.css';
import '../../styles/admin-analytics.css';

interface TopPost {
  id: number;
  caption: string;
  kind: string;
  username: string;
  avatar: string;
  likes: number;
  comments: number;
  thumb: string | null;
  thumb_type: string | null;
}
interface TopUser {
  id: number;
  username: string;
  name: string;
  avatar: string;
  is_verified: boolean;
  role: string;
  followers: number;
}
interface Day {
  date: string;
  label: string;
  posts: number;
  comments: number;
  users: number;
}

type SeriesKey = 'posts' | 'comments' | 'users';
const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: 'posts', label: 'Postlar', color: '#e1306c' },
  { key: 'comments', label: 'Izohlar', color: '#a855f7' },
  { key: 'users', label: 'Yangi foydalanuvchilar', color: '#34d399' },
];

const W = 640;
const H = 240;
const PAD_L = 34;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 30;

/** Admin analitikasi: interaktiv grafik va Top-5 reytinglar. */
export default function Analytics() {
  const [topPosts, setTopPosts] = useState<TopPost[]>([]);
  const [topUsers, setTopUsers] = useState<TopUser[]>([]);
  const [days, setDays] = useState<Day[]>([]);
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({ posts: true, comments: true, users: true });
  const [hover, setHover] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await api<{ topPosts?: TopPost[]; topUsers?: TopUser[]; days?: Day[] }>('/admin/analytics');
      setTopPosts(d.topPosts ?? []);
      setTopUsers(d.topUsers ?? []);
      setDays(d.days ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Texnik nosozlik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const max = Math.max(...days.flatMap((d) => [d.posts, d.comments, d.users]), 1);
  const xCenter = (i: number) => PAD_L + (i + 0.5) * (innerW / Math.max(days.length, 1));
  const y = (v: number) => PAD_T + innerH - (v / max) * innerH;
  const barW = 11;
  const linePoints = days.map((d, i) => `${xCenter(i)},${y(d.users)}`).join(' ');
  const toggle = (key: SeriesKey) => setVisible((v) => ({ ...v, [key]: !v[key] }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Analitika</h1>
          <p>Reytinglar va haftalik o&apos;sish dinamikasi.</p>
        </div>
        <button type="button" className="admin-refresh" onClick={load}>
          <RefreshCw /> Yangilash
        </button>
      </div>

      {error ? (
        <div className="admin-card admin-error-box">
          <TriangleAlert />
          <b>Texnik nosozlik</b>
          <p className="muted small">{error}</p>
          <button type="button" className="btn-outline" onClick={load}>
            Qayta urinish
          </button>
        </div>
      ) : (
        <>
          <section className="admin-card analytics-chart-card">
            <div className="dash-section-head">
              <b>Haftalik o&apos;sish</b>
              <span className="muted small">ustunli va chiziqli grafik</span>
            </div>

            <div className="chart-legend">
              {SERIES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`legend-btn${visible[s.key] ? ' on' : ''}`}
                  onClick={() => toggle(s.key)}
                >
                  <i style={{ background: s.color }} />
                  {s.label}
                </button>
              ))}
            </div>

            <div className="chart-wrap">
              {hover !== null && days[hover] && (
                <div className="chart-tooltip" style={{ left: `${(xCenter(hover) / W) * 100}%` }}>
                  <b>{days[hover].date}</b>
                  <span>
                    <i style={{ background: '#e1306c' }} /> Postlar: {days[hover].posts}
                  </span>
                  <span>
                    <i style={{ background: '#a855f7' }} /> Izohlar: {days[hover].comments}
                  </span>
                  <span>
                    <i style={{ background: '#34d399' }} /> Foydalanuvchilar: {days[hover].users}
                  </span>
                </div>
              )}

              {loading ? (
                <Skeleton className="chart-skeleton" />
              ) : (
                <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="Haftalik o'sish grafigi">
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                    <g key={t}>
                      <line
                        x1={PAD_L}
                        x2={W - PAD_R}
                        y1={PAD_T + innerH * t}
                        y2={PAD_T + innerH * t}
                        stroke="currentColor"
                        strokeOpacity="0.08"
                      />
                      <text x={PAD_L - 8} y={PAD_T + innerH * t + 4} textAnchor="end" className="chart-axis">
                        {Math.round(max * (1 - t))}
                      </text>
                    </g>
                  ))}

                  {days.map((d, i) => (
                    <g
                      key={d.date}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                    >
                      <rect
                        x={xCenter(i) - innerW / days.length / 2}
                        y={PAD_T}
                        width={innerW / days.length}
                        height={innerH}
                        fill="transparent"
                      />
                      {visible.posts && (
                        <rect
                          x={xCenter(i) - barW - 2}
                          y={y(d.posts)}
                          width={barW}
                          height={Math.max(2, PAD_T + innerH - y(d.posts))}
                          rx={4}
                          fill="#e1306c"
                          className="chart-bar-rect"
                        />
                      )}
                      {visible.comments && (
                        <rect
                          x={xCenter(i) + 2}
                          y={y(d.comments)}
                          width={barW}
                          height={Math.max(2, PAD_T + innerH - y(d.comments))}
                          rx={4}
                          fill="#a855f7"
                          className="chart-bar-rect"
                        />
                      )}
                      <text x={xCenter(i)} y={H - 8} textAnchor="middle" className="chart-axis">
                        {d.label}
                      </text>
                    </g>
                  ))}

                  {visible.users && (
                    <>
                      <polyline
                        points={linePoints}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        className="chart-line"
                      />
                      {days.map((d, i) => (
                        <circle key={d.date} cx={xCenter(i)} cy={y(d.users)} r="4" fill="#34d399" stroke="var(--card)" strokeWidth="2" />
                      ))}
                    </>
                  )}
                </svg>
              )}
            </div>
          </section>

          <div className="analytics-ranks">
            <section className="admin-card analytics-rank">
              <div className="dash-section-head">
                <b>Eng ko&apos;p like olgan postlar</b>
                <span className="muted small">Top 5</span>
              </div>
              <div className="rank-list">
                {topPosts.map((p, i) => (
                  <div className="rank-item" key={p.id}>
                    <span className={`rank-num rank-${i + 1}`}>{i + 1}</span>
                    <span className="rank-thumb">
                      {p.thumb && p.thumb_type !== 'video' ? <img src={p.thumb} alt="" /> : <Heart />}
                    </span>
                    <div className="rank-info">
                      <b>@{p.username}</b>
                      <span className="muted">{p.caption || 'Izohsiz'}</span>
                    </div>
                    <span className="rank-metric">
                      <Heart /> {p.likes}
                    </span>
                  </div>
                ))}
                {!loading && topPosts.length === 0 && <p className="admin-empty">Post yo&apos;q</p>}
              </div>
            </section>

            <section className="admin-card analytics-rank">
              <div className="dash-section-head">
                <b>Eng ko&apos;p obunachiga ega profillar</b>
                <span className="muted small">Top 5</span>
              </div>
              <div className="rank-list">
                {topUsers.map((u, i) => (
                  <Link className="rank-item" key={u.id} to={`/admin/users?q=${encodeURIComponent(u.username)}`}>
                    <span className={`rank-num rank-${i + 1}`}>{i + 1}</span>
                    <Avatar user={u} size="sm" />
                    <div className="rank-info">
                      <b>
                        {u.username}
                        {u?.is_verified ? <VerifiedBadge size={11} /> : null}
                        <RoleBadge role={u.role} />
                      </b>
                      <span className="muted">{u.name || 'Ismsiz'}</span>
                    </div>
                    <span className="rank-metric">
                      <Users /> {u.followers}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
