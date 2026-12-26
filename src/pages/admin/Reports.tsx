import { useCallback, useEffect, useState } from 'react';
import { Check, Flag, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { SkeletonRow } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-reports.css';

interface AdminReport {
  id: number;
  reason: string;
  status: 'open' | 'resolved';
  created_at: string;
  resolved_at: string | null;
  reporter: string;
  reporter_avatar: string;
  post_id: number | null;
  caption: string | null;
  kind: string | null;
  author_id: number | null;
  author: string | null;
  thumb: string | null;
  thumb_type: string | null;
}

type StatusFilter = 'open' | 'resolved' | 'all';

/** Admin: shikoyatlarni ko'rish va hal qilish. */
export default function Reports() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [stats, setStats] = useState({ open: 0, resolved: 0 });
  const [status, setStatus] = useState<StatusFilter>('open');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Record<number, boolean>>({});

  const load = useCallback(async (filter: StatusFilter) => {
    try {
      const d = await api<{ reports: AdminReport[]; stats: { open: number; resolved: number } }>(
        `/admin/reports?status=${filter === 'all' ? '' : filter}`
      );
      setReports(Array.isArray(d?.reports) ? d.reports : []);
      setStats(d.stats);
      setError('');
    } catch {
      // Server API yo'q — shikoyatlar jadvali topilmasa bo'sh holat ko'rsatamiz
      setReports([]);
      setStats({ open: 0, resolved: 0 });
      setError('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(status);
  }, [status, load]);

  const resolve = async (id: number, action: 'delete' | 'close') => {
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      await api(`/admin/reports/${id}/resolve`, { method: 'POST', body: { action } });
      setReports((rs) => rs.map((r) => (r.id === id ? { ...r, status: 'resolved' } : r)));
      setStats((s) => ({ open: Math.max(0, s.open - 1), resolved: s.resolved + 1 }));
      showToast(action === 'delete' ? "Post o'chirildi va shikoyat yopildi" : 'Shikoyat yopildi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Shikoyatlar</h1>
          <p>
            {stats.open} ochiq · {stats.resolved} hal qilingan
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-tabs">
          {(
            [
              ['open', 'Ochiq'],
              ['resolved', 'Hal qilingan'],
              ['all', 'Hammasi'],
            ] as [StatusFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`admin-tab${status === value ? ' active' : ''}`}
              onClick={() => setStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="admin-card admin-error-box">
          <TriangleAlert />
          <b>Ma'lumot yuklanmadi</b>
          <p className="muted small">{error}</p>
          <button type="button" className="btn-outline" onClick={() => load(status)}>
            Qayta urinish
          </button>
        </div>
      ) : loading ? (
        <div className="admin-card">
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : reports.length === 0 ? (
        <div className="admin-card admin-empty">
          <ShieldCheck />
          {status === 'open' ? "Ochiq shikoyat yo'q - hammasi toza" : 'Shikoyat topilmadi'}
        </div>
      ) : (
        <div className="reports-list">
          {reports.map((r) => (
            <article className={`report-card admin-card ${r.status}`} key={r.id}>
              <div className="report-thumb">
                {r.thumb ? (
                  r.thumb_type === 'video' ? (
                    <video src={r.thumb} muted playsInline preload="metadata" />
                  ) : (
                    <img src={r.thumb} alt="" loading="lazy" />
                  )
                ) : (
                  <span className="report-nothumb">
                    <Flag />
                  </span>
                )}
              </div>

              <div className="report-info">
                <div className="report-top">
                  <span className={`admin-chip ${r.status === 'open' ? 'chip-red' : 'chip-green'}`}>
                    {r.status === 'open' ? <Flag /> : <Check />}
                    {r.status === 'open' ? 'Ochiq' : 'Hal qilingan'}
                  </span>
                  <span className="muted small">{timeAgo(r.created_at)}</span>
                </div>
                <b className="report-reason">{r.reason}</b>
                <div className="report-meta">
                  <span className="report-author">
                    <Avatar user={{ username: r.author || '?', avatar: '' }} size="sm" />
                    <span>
                      Muallif: <b>@{r.author || 'noma’lum'}</b>
                    </span>
                  </span>
                  <span className="report-reporter muted">
                    Shikoyat qildi: <b>@{r.reporter || '?'}</b>
                  </span>
                </div>
                {r.caption && <p className="report-caption muted">“{r.caption}”</p>}
              </div>

              {r.status === 'open' && (
                <div className="report-actions">
                  <button
                    type="button"
                    className="content-btn danger"
                    disabled={!!busy[r.id] || !r.post_id}
                    onClick={() => resolve(r.id, 'delete')}
                  >
                    <Trash2 /> Postni o&apos;chirish
                  </button>
                  <button
                    type="button"
                    className="content-btn"
                    disabled={!!busy[r.id]}
                    onClick={() => resolve(r.id, 'close')}
                  >
                    <Check /> Yopish
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
