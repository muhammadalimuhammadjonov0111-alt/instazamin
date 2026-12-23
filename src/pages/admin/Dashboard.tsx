import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Film,
  Images,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { Avatar } from '../../components/Avatar';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import '../../styles/admin-common.css';
import '../../styles/admin-dashboard.css';

interface DashStat {
  key: string;
  label: string;
  value: number;
  growth: number;
}
interface Day {
  date: string;
  label: string;
  value: number;
}
interface RecentUser {
  id: number;
  username: string;
  name: string;
  avatar: string;
  is_verified: boolean;
  is_premium: boolean;
  created_at: string;
}

const STAT_ICONS: Record<string, LucideIcon> = {
  users: Users,
  posts: Images,
  reels: Film,
  activity: Activity,
};

/** Admin dashboard: statistika, haftalik grafik va oxirgi foydalanuvchilar. */
export default function Dashboard() {
  const [stats, setStats] = useState<DashStat[]>([]);
  const [days, setDays] = useState<Day[]>([]);
  const [recent, setRecent] = useState<RecentUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await api<{ stats: DashStat[]; days: Day[]; recentUsers: RecentUser[] }>('/admin/dashboard');
      setStats(d.stats);
      setDays(Array.isArray(d?.days) ? d.days : []);
      setRecent(Array.isArray(d?.recentUsers) ? d.recentUsers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Texnik nosozlik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const maxDay = Math.max(...days.map((d) => d.value), 1);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Platforma umumiy holati va haftalik faollik.</p>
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
          <div className="dash-stats">
            {stats.map((s) => {
              const Icon = STAT_ICONS[s.key] ?? Activity;
              return (
                <div className={`dash-card dash-${s.key}`} key={s.key}>
                  <span className="dash-icon">
                    <Icon />
                  </span>
                  <span className="dash-value">{loading ? '...' : <AnimatedNumber value={s.value} />}</span>
                  <span className="dash-label">{s.label}</span>
                  <span className={`dash-growth${s.growth >= 0 ? ' up' : ' down'}`}>
                    {s.growth >= 0 ? <TrendingUp /> : <TrendingDown />}
                    {Math.min(Math.abs(s.growth), 999)}
                    {Math.abs(s.growth) > 999 ? '+' : ''}%
                  </span>
                </div>
              );
            })}
          </div>

          <div className="dash-main">
            <section className="dash-chart admin-card">
              <div className="dash-section-head">
                <b>Haftalik faollik</b>
                <span className="muted small">Postlar + izohlar + xabarlar</span>
              </div>
              <div className="chart-bars">
                {days.map((d, i) => (
                  <div className="chart-bar" key={d.date} title={`${d.date}: ${d.value}`}>
                    <span className="chart-value">{d.value}</span>
                    <span
                      className="chart-bar-fill"
                      style={{ height: `${Math.max(6, (d.value / maxDay) * 100)}%`, animationDelay: `${i * 0.06}s` }}
                    />
                    <span className="chart-label">{d.label}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="dash-recent admin-card">
              <div className="dash-section-head">
                <b>Yangi foydalanuvchilar</b>
                <span className="muted small">oxirgi {recent.length} ta</span>
              </div>
              <div className="dash-recent-list">
                {recent.map((u) => (
                  <div className="dash-recent-item" key={u.id}>
                    <Avatar user={u} size="sm" />
                    <div className="dash-recent-info">
                      <b>
                        {u.username}
                        {u?.is_verified ? <VerifiedBadge size={11} /> : null}
                      </b>
                      <span className="muted">{u.name || 'Ismsiz'}</span>
                    </div>
                    <span className="dash-recent-time muted">{timeAgo(u.created_at)}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
