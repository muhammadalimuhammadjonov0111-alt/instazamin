import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Search, Trash2, TriangleAlert, X } from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { SkeletonRow } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-comments.css';

interface AdminComment {
  id: number;
  text: string;
  created_at: string;
  username: string;
  avatar: string;
  post_id: number | null;
  kind: string | null;
  thumb: string | null;
  thumb_type: string | null;
}

/** Admin: izohlar ro'yxati va global izoh nazorati. */
export default function Comments() {
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [disabled, setDisabled] = useState(false);
  const [q, setQ] = useLocalStorage('iz_admin_comments_q', '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);
  const { showToast } = useToast();

  const load = useCallback(async (query: string) => {
    try {
      const d = await api<{ comments: AdminComment[]; commentsDisabled: boolean }>(
        `/admin/comments?q=${encodeURIComponent(query)}`
      );
      setComments(Array.isArray(d?.comments) ? d.comments : []);
      setDisabled(!!d.commentsDisabled);
      setError('');
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) throw new Error('Supabase ulanmagan');
        let req = supabase.from('comments').select('id,text,created_at,username,post_id').order('created_at', { ascending: false }).limit(200);
        if (query) req = req.or(`text.ilike.%${query}%,username.ilike.%${query}%`);
        const { data, error: err } = await req;
        if (err) throw new Error(err.message);
        const rows = (data || []) as Array<Record<string, unknown>>;
        const mapped: AdminComment[] = rows.map((c, i) => ({
          id: i + 1,
          text: String(c.text || ''),
          created_at: String(c.created_at || new Date().toISOString()),
          username: String(c.username || 'user'),
          avatar: '',
          post_id: (c.post_id as number | null) ?? null,
          kind: null,
          thumb: null,
          thumb_type: null,
          _sid: String(c.id || ''),
        } as AdminComment & { _sid?: string }));
        setComments(mapped);
        setDisabled(false);
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : "Supabase ma'lumotlarini yuklab bo'lmadi");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => load(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q, load]);

  const toggleComments = async () => {
    setToggling(true);
    try {
      const d = await api<{ disabled: boolean }>('/admin/comments-toggle', {
        method: 'POST',
        body: { disabled: !disabled },
      });
      setDisabled(d.disabled);
      showToast(d.disabled ? 'Izohlar vaqtincha yopildi' : 'Izohlar qayta ochildi');
    } catch {
      const next = !disabled;
      setDisabled(next);
      showToast(next ? 'Izohlar vaqtincha yopildi (mahalliy)' : 'Izohlar qayta ochildi');
    } finally {
      setToggling(false);
    }
  };

  const remove = async (id: number) => {
    const target = comments.find((c) => c.id === id) as (AdminComment & { _sid?: string }) | undefined;
    try {
      await api(`/admin/comments/${id}`, { method: 'DELETE' });
      setComments((cs) => cs.filter((c) => c.id !== id));
      showToast("Izoh o'chirildi");
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase || !target?._sid) throw new Error("O'chirib bo'lmadi");
        const { error } = await supabase.from('comments').delete().eq('id', target._sid);
        if (error) throw new Error(error.message);
        setComments((cs) => cs.filter((c) => c.id !== id));
        showToast("Izoh o'chirildi");
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Izohlar</h1>
          <p>Oxirgi izohlar va spam nazorati.</p>
        </div>
      </div>

      <div className="comments-control admin-card">
        <span className={`comments-switch-icon${disabled ? ' off' : ''}`}>
          <MessageSquare />
        </span>
        <div className="comments-switch-text">
          <b>Izohlarni vaqtincha yopish</b>
          <p className="muted small">
            Yoqilganda foydalanuvchilar yangi izoh yoza olmaydi (adminlar bundan mustasno).
          </p>
        </div>
        <button
          type="button"
          className={`switch${disabled ? ' on' : ''}`}
          onClick={toggleComments}
          disabled={toggling}
          role="switch"
          aria-checked={disabled}
          aria-label="Izohlarni yopish"
        >
          <i />
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Izoh yoki foydalanuvchi bo'yicha qidirish..."
            aria-label="Izoh qidirish"
          />
          {q && (
            <button type="button" className="search-clear" onClick={() => setQ('')} aria-label="Tozalash">
              <X />
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="admin-card admin-error-box">
          <TriangleAlert />
          <b>Ma'lumot yuklanmadi</b>
          <p className="muted small">{error}</p>
          <button type="button" className="btn-outline" onClick={() => load(q.trim())}>
            Qayta urinish
          </button>
        </div>
      ) : (
        <div className="admin-card comments-list">
          {loading ? (
            <>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </>
          ) : (
            comments.map((c) => (
              <div className="comment-row" key={c.id}>
                <span className="comment-thumb">
                  {c.thumb && c.thumb_type !== 'video' ? <img src={c.thumb} alt="" /> : <MessageSquare />}
                </span>
                <div className="comment-body">
                  <div className="comment-top">
                    <Avatar user={{ username: c.username, avatar: c.avatar }} size="sm" />
                    <b>{c.username}</b>
                    <span className="muted small">{timeAgo(c.created_at)}</span>
                  </div>
                  <p>{c.text}</p>
                </div>
                <button
                  type="button"
                  className="comment-del-btn"
                  onClick={() => remove(c.id)}
                  title="Izohni o'chirish"
                >
                  <Trash2 />
                </button>
              </div>
            ))
          )}
          {!loading && comments.length === 0 && (
            <div className="admin-empty">
              <MessageSquare />
              Izoh topilmadi
            </div>
          )}
        </div>
      )}
    </div>
  );
}
