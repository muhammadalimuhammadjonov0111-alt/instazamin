import { useCallback, useEffect, useState } from 'react';
import { Check, LifeBuoy, Send, TriangleAlert } from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { SkeletonRow } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-support.css';

interface Ticket {
  id: number;
  subject: string;
  text: string;
  status: string;
  admin_reply: string;
  created_at: string;
  answered_at: string | null;
  username: string;
  avatar: string;
}

type Filter = 'all' | 'open' | 'answered';

/** Admin: foydalanuvchilar murojaatlari (Support Inbox). */
export default function Support() {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState({ open: 0, answered: 0 });
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replies, setReplies] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<Record<number, boolean>>({});

  const load = useCallback(async () => {
    try {
      const d = await api<{ tickets: Ticket[]; stats: { open: number; answered: number } }>('/admin/support');
      setTickets(Array.isArray(d?.tickets) ? d.tickets : []);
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

  const sendReply = async (id: number) => {
    const text = (replies[id] || '').trim();
    if (!text) return;
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      await api(`/admin/support/${id}/reply`, { method: 'POST', body: { text } });
      setTickets((ts) =>
        ts.map((t) => (t.id === id ? { ...t, admin_reply: text, status: 'answered' } : t))
      );
      setStats((s) => ({ open: Math.max(0, s.open - 1), answered: s.answered + 1 }));
      setReplies((r) => ({ ...r, [id]: '' }));
      showToast('Javob yuborildi - foydalanuvchiga bildirishnoma bordi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  };

  const shown = tickets.filter((t) => filter === 'all' || t.status === filter);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Murojaatlar</h1>
          <p>
            {stats.open} yangi · {stats.answered} javob berilgan
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-tabs">
          {(
            [
              ['all', 'Hammasi'],
              ['open', 'Yangi'],
              ['answered', 'Javob berilgan'],
            ] as [Filter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`admin-tab${filter === value ? ' active' : ''}`}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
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
      ) : shown.length === 0 ? (
        <div className="admin-card admin-empty">
          <LifeBuoy />
          Murojaat topilmadi
        </div>
      ) : (
        <div className="support-list">
          {shown.map((t) => (
            <article className={`support-card admin-card ${t.status}`} key={t.id}>
              <div className="support-head">
                <Avatar user={{ username: t.username, avatar: t.avatar }} size="sm" />
                <b>@{t.username}</b>
                <span className="muted small">{timeAgo(t.created_at)}</span>
                <span className={`admin-chip ${t.status === 'open' ? 'chip-gold' : 'chip-green'}`}>
                  {t.status === 'open' ? 'Yangi' : <><Check /> Javob berilgan</>}
                </span>
              </div>
              <h3 className="support-subject">{t.subject}</h3>
              <p className="support-text">{t.text}</p>

              {t.admin_reply && (
                <div className="support-reply">
                  <b>Admin javobi:</b> {t.admin_reply}
                </div>
              )}

              <div className="support-answer">
                <textarea
                  value={replies[t.id] || ''}
                  onChange={(e) => setReplies((r) => ({ ...r, [t.id]: e.target.value }))}
                  placeholder="Javob yozing..."
                  rows={2}
                  maxLength={2000}
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy[t.id] || !(replies[t.id] || '').trim()}
                  onClick={() => sendReply(t.id)}
                >
                  <Send /> Javob berish
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
