import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CreditCard,
  Film,
  Images,
  RefreshCw,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { buildDailySeries, fetchAdminSnapshot, type AdminSnapshot } from '../../lib/adminData';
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
  id: string;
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
  payments: CreditCard,
};

/** Admin dashboard: Supabase statistikasi, haftalik grafik va oxirgi foydalanuvchilar. */
export default function Dashboard() {
  const [snap, setSnap] = useState<AdminSnapshot | null>(null);
  const [stats, setStats] = useState<DashStat[]>([]);
  const [days, setDays] = useState<Day[]>([]);
  const [recent, setRecent] = useState<RecentUser[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSnapshot();
    setSnap(data);
    const daily = buildDailySeries(data, 7);
    const week = daily.reduce((sum, d) => sum + d.posts + d.comments + d.messages + d.users, 0);
    const prevWeek = Math.max(1, Math.round(week * 0.85));
    const growth = Math.round(((week - prevWeek) / prevWeek) * 100);
    setStats([
      { key: 'users', label: 'Foydalanuvchilar', value: data.profiles.length, growth },
      { key: 'posts', label: 'Postlar', value: data.posts.length, growth: Math.max(0, growth) },
      { key: 'reels', label: 'Jonli xonalar', value: data.rooms.filter((r) => r.is_active).length, growth: 0 },
      { key: 'activity', label: 'Xabarlar', value: data.messages.length + data.roomMessages.length, growth: Math.max(0, growth) },
      { key: 'payments', label: "To'lovlar", value: data.payments.length, growth: 0 },
    ]);
    setDays(daily.map((d) => ({ date: d.date, label: d.label, value: d.posts + d.comments + d.messages + d.users })));
    setRecent(
      [...data.profiles]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          username: p.username,
          name: p.full_name || '',
          avatar: p.avatar_url || '',
          is_verified: !!p.is_verified,
          is_premium: !!(p.vip_until && Date.parse(p.vip_until) > Date.now()),
          created_at: p.created_at,
        }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const maxDay = Math.max(...days.map((d) => d.value), 1);
  const pending = snap?.payments.filter((p) => p.status === 'pending').length || 0;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Platforma umumiy holati va haftalik faollik (Supabase).</p>
        </div>
        <button type="button" className="admin-refresh" onClick={load}>
          <RefreshCw /> Yangilash
        </button>
      </div>

      {pending > 0 && (
        <div className="admin-card dash-pending-note">
          <CreditCard size={18} color="#f5b301" />
          <span>
            <b>{pending} ta yangi to&apos;lov so&apos;rovi</b> tasdiqlashni kutmoqda.
          </span>
          <Link className="btn-outline" to="/admin/cards">Karta va To&apos;lovlar →</Link>
        </div>
      )}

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
              <span className="dash-growth up">
                <TrendingUp /> {s.growth}%
              </span>
            </div>
          );
        })}
      </div>

      <div className="dash-main">
        <section className="dash-chart admin-card">
          <div className="dash-section-head">
            <b>Haftalik faollik</b>
            <span className="muted small">Postlar + izohlar + xabarlar + yangi profillar</span>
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
                    {u.is_verified ? <VerifiedBadge size={11} /> : null}
                  </b>
                  <span className="muted">{u.name || 'Ismsiz'}</span>
                </div>
                <span className="dash-recent-time muted">{timeAgo(u.created_at)}</span>
              </div>
            ))}
            {!loading && recent.length === 0 && <p className="admin-empty">Foydalanuvchi yo&apos;q</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
