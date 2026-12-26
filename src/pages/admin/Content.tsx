import { useCallback, useEffect, useState } from 'react';
import {
  Film,
  Heart,
  Image as ImageIcon,
  Images,
  MapPin,
  MessageCircle,
  Play,
  Search,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Skeleton } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-content.css';

interface AdminPost {
  id: number;
  kind: 'post' | 'reel';
  caption: string;
  location: string;
  created_at: string;
  is_featured: boolean;
  user_id: number;
  username: string;
  avatar: string;
  likes: number;
  comments: number;
  thumb: string | null;
  thumb_type: string | null;
}
interface ContentStats {
  posts: number;
  reels: number;
  featured: number;
}
type KindFilter = 'all' | 'post' | 'reel';

/** Admin: barcha postlar va Reels nazorati. */
export default function Content() {
  const { showToast } = useToast();
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [stats, setStats] = useState<ContentStats>({ posts: 0, reels: 0, featured: 0 });
  const [kind, setKind] = useLocalStorage<KindFilter>('iz_admin_content_kind', 'all');
  const [q, setQ] = useLocalStorage('iz_admin_content_q', '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [toDelete, setToDelete] = useState<AdminPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (query: string, kindFilter: KindFilter) => {
    try {
      const d = await api<{ posts: AdminPost[]; stats: ContentStats }>(
        `/admin/posts?q=${encodeURIComponent(query)}&kind=${kindFilter === 'all' ? '' : kindFilter}`
      );
      setPosts(Array.isArray(d?.posts) ? d.posts : []);
      setStats(d.stats);
      setError('');
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) throw new Error('Supabase ulanmagan');
        let req = supabase.from('posts').select('id,user_id,username,user_avatar,media_url,caption,likes_count,views_count,created_at').order('created_at', { ascending: false }).limit(200);
        if (query) req = req.or(`caption.ilike.%${query}%,username.ilike.%${query}%`);
        const { data, error: err } = await req;
        if (err) throw new Error(err.message);
        const rows = (data || []) as Array<Record<string, unknown>>;
        const mapped: AdminPost[] = rows.map((p, i) => {
          const media = String(p.media_url || '');
          const isVideo = /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(media) || media.startsWith('data:video');
          return {
            id: i + 1,
            kind: isVideo ? 'reel' : 'post',
            caption: String(p.caption || ''),
            location: '',
            created_at: String(p.created_at || new Date().toISOString()),
            is_featured: false,
            user_id: 0,
            username: String(p.username || 'user'),
            avatar: String(p.user_avatar || ''),
            likes: Number(p.likes_count || 0),
            comments: 0,
            thumb: media || null,
            thumb_type: isVideo ? 'video' : (media ? 'image' : null),
            _sid: String(p.id || ''),
          } as AdminPost & { _sid?: string };
        }).filter((p) => kindFilter === 'all' ? true : p.kind === kindFilter);
        setPosts(mapped);
        setStats({
          posts: mapped.filter((p) => p.kind === 'post').length,
          reels: mapped.filter((p) => p.kind === 'reel').length,
          featured: 0,
        });
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : "Supabase ma'lumotlarini yuklab bo'lmadi");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => load(q.trim(), kind), 250);
    return () => window.clearTimeout(t);
  }, [q, kind, load]);

  const feature = async (id: number) => {
    setBusy((b) => ({ ...b, [`f-${id}`]: true }));
    try {
      const d = await api<{ is_featured: boolean }>(`/admin/posts/${id}/feature`, { method: 'POST' });
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, is_featured: d.is_featured } : p)));
      setStats((s) => ({ ...s, featured: Math.max(0, s.featured + (d.is_featured ? 1 : -1)) }));
      showToast(d.is_featured ? "Top ro'yxatiga qo'shildi" : "Top ro'yxatidan olindi");
    } catch {
      const target = posts.find((p) => p.id === id);
      const next = !target?.is_featured;
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, is_featured: next } : p)));
      setStats((s) => ({ ...s, featured: Math.max(0, s.featured + (next ? 1 : -1)) }));
      showToast(next ? "Top ro'yxatiga qo'shildi" : "Top ro'yxatidan olindi");
    } finally {
      setBusy((b) => ({ ...b, [`f-${id}`]: false }));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`/admin/posts/${toDelete.id}`, { method: 'DELETE' });
      setPosts((ps) => ps.filter((p) => p.id !== toDelete.id));
      setStats((s) => ({
        posts: s.posts - (toDelete.kind === 'post' ? 1 : 0),
        reels: s.reels - (toDelete.kind === 'reel' ? 1 : 0),
        featured: s.featured - (toDelete.is_featured ? 1 : 0),
      }));
      showToast("Post o'chirildi");
      setToDelete(null);
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        const sid = (toDelete as unknown as { _sid?: string })._sid;
        if (!supabase || !sid) throw new Error("O'chirib bo'lmadi");
        const { error } = await supabase.from('posts').delete().eq('id', sid);
        if (error) throw new Error(error.message);
        setPosts((ps) => ps.filter((p) => p.id !== toDelete.id));
        setStats((s) => ({
          posts: s.posts - (toDelete.kind === 'post' ? 1 : 0),
          reels: s.reels - (toDelete.kind === 'reel' ? 1 : 0),
          featured: s.featured - (toDelete.is_featured ? 1 : 0),
        }));
        showToast("Post o'chirildi");
        setToDelete(null);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Postlar va Reels</h1>
          <p>
            {stats.posts} post · {stats.reels} reel · {stats.featured} tavsiya etilgan
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-tabs">
          {(
            [
              ['all', 'Hammasi'],
              ['post', 'Postlar'],
              ['reel', 'Reels'],
            ] as [KindFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`admin-tab${kind === value ? ' active' : ''}`}
              onClick={() => setKind(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="admin-search">
          <Search />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Muallif yoki izoh bo'yicha qidirish..."
            aria-label="Kontent qidirish"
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
          <button type="button" className="btn-outline" onClick={() => load(q.trim(), kind)}>
            Qayta urinish
          </button>
        </div>
      ) : (
        <div className="content-grid">
          {loading
            ? Array.from({ length: 6 }, (_, i) => (
                <div className="content-card admin-card" key={i}>
                  <Skeleton className="content-thumb" />
                  <div className="content-body">
                    <Skeleton className="sk-line w60" />
                    <Skeleton className="sk-line w40" />
                  </div>
                </div>
              ))
            : posts.map((p) => (
                <article className={`content-card admin-card${p.is_featured ? ' featured' : ''}`} key={p.id}>
                  <div className="content-thumb">
                    {p.thumb ? (
                      p.thumb_type === 'video' ? (
                        <video src={p.thumb} muted playsInline preload="metadata" />
                      ) : (
                        <img src={p.thumb} alt="" loading="lazy" />
                      )
                    ) : (
                      <span className="content-noimg">
                        <ImageIcon />
                      </span>
                    )}
                    <span className={`content-kind ${p.kind}`}>
                      {p.kind === 'reel' ? (
                        <>
                          <Film /> Reel
                        </>
                      ) : (
                        <>
                          <ImageIcon /> Post
                        </>
                      )}
                    </span>
                    {p.thumb_type === 'video' && (
                      <span className="content-play">
                        <Play fill="currentColor" />
                      </span>
                    )}
                    {p.is_featured && (
                      <span className="content-featured">
                        <Star fill="currentColor" /> Top
                      </span>
                    )}
                  </div>

                  <div className="content-body">
                    <div className="content-author">
                      <Avatar user={{ username: p.username, avatar: p.avatar }} size="sm" />
                      <b>{p.username}</b>
                      <span className="muted">{timeAgo(p.created_at)}</span>
                    </div>
                    <p className="content-caption">{p.caption || 'Izohsiz'}</p>
                    <div className="content-meta">
                      <span>
                        <Heart /> {p.likes}
                      </span>
                      <span>
                        <MessageCircle /> {p.comments}
                      </span>
                      {p.location && (
                        <span>
                          <MapPin /> {p.location}
                        </span>
                      )}
                    </div>
                    <div className="content-actions">
                      <button
                        type="button"
                        className={`content-btn${p.is_featured ? ' on' : ''}`}
                        disabled={!!busy[`f-${p.id}`]}
                        onClick={() => feature(p.id)}
                      >
                        <Star /> {p.is_featured ? 'Tavsiyadan olish' : 'Top qilish'}
                      </button>
                      <button type="button" className="content-btn danger" onClick={() => setToDelete(p)}>
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                </article>
              ))}

          {!loading && posts.length === 0 && (
            <div className="admin-empty content-empty">
              <Images />
              Kontent topilmadi
            </div>
          )}
        </div>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Postni o'chirish"
          text="Post va unga tegishli like, izohlar butunlay o'chadi. Davom etasizmi?"
          confirmLabel="O'chirish"
          danger
          busy={deleting}
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
