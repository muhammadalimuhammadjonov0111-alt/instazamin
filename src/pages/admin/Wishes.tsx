import { useCallback, useEffect, useState } from 'react';
import { Check, Crown, Lightbulb, TriangleAlert } from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { SkeletonRow } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-wishes.css';

interface Wish {
  id: number;
  text: string;
  status: 'new' | 'accepted' | 'done';
  created_at: string;
  updated_at: string | null;
  username: string;
  avatar: string;
  is_premium: boolean;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: 'Yangi', cls: 'chip-gold' },
  accepted: { label: 'Qabul qilindi', cls: 'chip-blue' },
  done: { label: 'Bajarildi', cls: 'chip-green' },
};

/** Admin: Zamin Millioner g'oya buyurtmalari. */
export default function Wishes() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [stats, setStats] = useState({ new: 0, accepted: 0, done: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const { showToast } = useToast();

  const load = useCallback(async () => {
    try {
      const d = await api<{ wishes: Wish[]; stats: typeof stats }>('/admin/wishes');
      setWishes(Array.isArray(d?.wishes) ? d.wishes : []);
      setStats(d.stats);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Texnik nosozlik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: number, status: 'accepted' | 'done') => {
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      await api(`/admin/wishes/${id}/status`, { method: 'POST', body: { status } });
      setWishes((ws) => ws.map((w) => (w.id === id ? { ...w, status } : w)));
      showToast('Holat yangilandi va foydalanuvchiga xabar yuborildi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Millioner Buyurtmalari</h1>
          <p>Zamin Millioner foydalanuvchilarning shaxsiy g&apos;oya buyurtmalari.</p>
        </div>
      </div>

      <div className="wish-stats">
        <div className="wish-stat">
          <Lightbulb />
          <b>{stats.new}</b>
          <span>Yangi</span>
        </div>
        <div className="wish-stat">
          <Check />
          <b>{stats.accepted}</b>
          <span>Qabul qilindi</span>
        </div>
        <div className="wish-stat">
          <Crown />
          <b>{stats.done}</b>
          <span>Bajarildi</span>
        </div>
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
      ) : loading ? (
        <div className="admin-card">
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : wishes.length === 0 ? (
        <div className="admin-card admin-empty">
          <Lightbulb />
          Hali millioner buyurtmasi yo&apos;q
        </div>
      ) : (
        <div className="wish-list">
          {wishes.map((w) => (
            <article className={`wish-admin-card admin-card ${w.status}`} key={w.id}>
              <div className="wac-head">
                <Avatar user={w} size="sm" />
                <b>@{w.username}</b>
                {w.is_premium && <Crown className="wac-crown" />}
                <span className="muted small">{timeAgo(w.created_at)}</span>
                <span className={`admin-chip ${STATUS[w.status].cls}`}>{STATUS[w.status].label}</span>
              </div>
              <p className="wac-text">{w.text}</p>
              <div className="wac-actions">
                <button
                  type="button"
                  disabled={!!busy[w.id] || w.status !== 'new'}
                  onClick={() => setStatus(w.id, 'accepted')}
                >
                  <Check /> Qabul qilindi
                </button>
                <button
                  type="button"
                  disabled={!!busy[w.id] || w.status === 'done'}
                  onClick={() => setStatus(w.id, 'done')}
                >
                  <Crown /> Bajarildi
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
