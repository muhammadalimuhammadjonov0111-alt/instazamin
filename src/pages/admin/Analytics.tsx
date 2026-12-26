import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Heart, Images, MessageCircle, RefreshCw, Users } from 'lucide-react';
import { buildDailySeries, fetchAdminSnapshot, isVipActive, type AdminDay, type AdminSnapshot } from '../../lib/adminData';
import { formatUzs } from '../../lib/monetization';
import { Avatar } from '../../components/Avatar';
import { RoleBadge } from '../../components/RoleBadge';
import { Skeleton } from '../../components/Skeleton';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import '../../styles/admin-common.css';
import '../../styles/admin-analytics.css';

type SeriesKey = 'posts' | 'comments' | 'users' | 'payments';
const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: 'posts', label: 'Postlar', color: '#e1306c' },
  { key: 'comments', label: 'Izohlar / Xabarlar', color: '#a855f7' },
  { key: 'users', label: 'Yangi foydalanuvchilar', color: '#34d399' },
  { key: 'payments', label: "To'lovlar", color: '#f5b301' },
];

const W = 640;
const H = 240;
const PAD_L = 34;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 30;

/** Admin analitikasi: Supabase'dagi haqiqiy ma'lumotlar asosida grafik va reytinglar. */
export default function Analytics() {
  const [snap, setSnap] = useState<AdminSnapshot | null>(null);
  const [days, setDays] = useState<AdminDay[]>([]);
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
    posts: true,
    comments: true,
    users: true,
    payments: true,
  });
  const [hover, setHover] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSnapshot();
    setSnap(data);
    setDays(buildDailySeries(data, 7));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const topPosts = [...(snap?.posts || [])]
    .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0))
    .slice(0, 5);
  const topUsers = [...(snap?.profiles || [])]
    .sort((a, b) => (b.followers?.length || 0) - (a.followers?.length || 0) || (b.zamin_coins || 0) - (a.zamin_coins || 0))
    .slice(0, 5);
  const recentPayments = (snap?.payments || []).slice(0, 5);

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const max = Math.max(
    ...days.flatMap((d) => [d.posts, d.comments, d.users, d.payments]),
    1
  );
  const xCenter = (i: number) => PAD_L + (i + 0.5) * (innerW / Math.max(days.length, 1));
  const y = (v: number) => PAD_T + innerH - (v / max) * innerH;
  const barW = 10;
  const linePoints = days.map((d, i) => `${xCenter(i)},${y(d.users)}`).join(' ');
  const toggle = (key: SeriesKey) => setVisible((v) => ({ ...v, [key]: !v[key] }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Analitika</h1>
          <p>Supabase ma&apos;lumotlari asosida reytinglar va haftalik o&apos;sish dinamikasi.</p>
        </div>
        <button type="button" className="admin-refresh" onClick={load}>
          <RefreshCw /> Yangilash
        </button>
      </div>

      <div className="analytics-kpis">
        <div className="admin-card analytics-kpi">
          <Users size={18} color="#34d399" />
          <b>{snap?.profiles.length ?? '...'}</b>
          <span>Foydalanuvchilar</span>
        </div>
        <div className="admin-card analytics-kpi">
          <Images size={18} color="#e1306c" />
          <b>{snap?.posts.length ?? '...'}</b>
          <span>Postlar</span>
        </div>
        <div className="admin-card analytics-kpi">
          <MessageCircle size={18} color="#a855f7" />
          <b>{(snap?.messages.length || 0) + (snap?.roomMessages.length || 0) + (snap?.comments.length || 0)}</b>
          <span>Xabar va izohlar</span>
        </div>
        <div className="admin-card analytics-kpi">
          <CreditCard size={18} color="#f5b301" />
          <b>{snap?.payments.length ?? '...'}</b>
          <span>To&apos;lov so&apos;rovlari</span>
        </div>
      </div>

      <section className="admin-card analytics-chart-card">
        <div className="dash-section-head">
          <b>Haftalik o&apos;sish</b>
          <span className="muted small">ustunli va chiziqli grafik · real ma&apos;lumot</span>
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
              <span>
                <i style={{ background: '#f5b301' }} /> To&apos;lovlar: {days[hover].payments}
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
                <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect
                    x={xCenter(i) - innerW / days.length / 2}
                    y={PAD_T}
                    width={innerW / days.length}
                    height={innerH}
                    fill="transparent"
                  />
                  {visible.posts && (
                    <rect
                      x={xCenter(i) - barW - 3}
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
                      x={xCenter(i) + 1}
                      y={y(d.comments)}
                      width={barW}
                      height={Math.max(2, PAD_T + innerH - y(d.comments))}
                      rx={4}
                      fill="#a855f7"
                      className="chart-bar-rect"
                    />
                  )}
                  {visible.payments && (
                    <rect
                      x={xCenter(i) + barW + 5}
                      y={y(d.payments)}
                      width={8}
                      height={Math.max(2, PAD_T + innerH - y(d.payments))}
                      rx={4}
                      fill="#f5b301"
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
                  {p.media_url && !p.media_url.startsWith('data:video') ? (
                    <img src={p.media_url.slice(0, 200000)} alt="" />
                  ) : (
                    <Heart />
                  )}
                </span>
                <div className="rank-info">
                  <b>@{p.username || 'noma’lum'}</b>
                  <span className="muted">{(p.caption || 'Izohsiz').slice(0, 60)}</span>
                </div>
                <span className="rank-metric">
                  <Heart /> {p.likes_count || 0}
                </span>
              </div>
            ))}
            {!loading && topPosts.length === 0 && <p className="admin-empty">Hali post yo&apos;q</p>}
          </div>
        </section>

        <section className="admin-card analytics-rank">
          <div className="dash-section-head">
            <b>Eng faol profillar</b>
            <span className="muted small">Top 5</span>
          </div>
          <div className="rank-list">
            {topUsers.map((u, i) => (
              <Link className="rank-item" key={u.id} to={`/admin/users?q=${encodeURIComponent(u.username)}`}>
                <span className={`rank-num rank-${i + 1}`}>{i + 1}</span>
                <Avatar user={{ username: u.username, avatar: u.avatar_url || '' }} size="sm" />
                <div className="rank-info">
                  <b>
                    {u.username}
                    {u.is_verified ? <VerifiedBadge size={11} /> : null}
                    <RoleBadge role={isVipActive(u.vip_until) ? 'vip' : undefined} />
                  </b>
                  <span className="muted">{u.full_name || 'Ismsiz'}</span>
                </div>
                <span className="rank-metric">
                  <Users /> {u.followers?.length || 0}
                </span>
              </Link>
            ))}
            {!loading && topUsers.length === 0 && <p className="admin-empty">Profil yo&apos;q</p>}
          </div>
        </section>
      </div>

      {recentPayments.length > 0 && (
        <section className="admin-card analytics-rank">
          <div className="dash-section-head">
            <b>So&apos;nggi to&apos;lov so&apos;rovlari</b>
            <Link className="muted small" to="/admin/cards">Barchasini ko&apos;rish →</Link>
          </div>
          <div className="rank-list">
            {recentPayments.map((p, i) => (
              <div className="rank-item" key={p.id}>
                <span className={`rank-num rank-${i + 1}`}>{i + 1}</span>
                <CreditCard size={17} color="#f5b301" />
                <div className="rank-info">
                  <b>@{p.username || 'noma’lum'}</b>
                  <span className="muted">{p.service_type} · {p.status}</span>
                </div>
                <span className="rank-metric">{formatUzs(p.amount_uzs)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
