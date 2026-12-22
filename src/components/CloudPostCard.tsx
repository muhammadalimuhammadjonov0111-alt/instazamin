import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Cloud, Heart, MessageCircle, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/format';
import {
  addCloudComment,
  fetchCloudComments,
  subscribeCloudComments,
  sendCloudNotification,
  updateCloudPostLikes,
  type CloudMessage,
  type CloudPost,
} from '../lib/cloud';
import { addCoins, removeCoins } from '../lib/useCoins';
import { markViewed } from '../lib/useViewed';
import '../styles/cloud-post.css';

/** Supabase bulutidan kelgan post (boshqa shahardagi foydalanuvchi). */
export function CloudPostCard({ post }: { post: CloudPost }) {
  const { user } = useAuth();
  const media = post.media_url || post.image || post.video_url || '';
  const isVideo =
    (post.media_type || post.type) === 'video' ||
    /^data:video/.test(media) ||
    /\.(mp4|webm|mov|ogg)(\?|$)/i.test(media);

  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(post.likes_count ?? 0);
  const [comments, setComments] = useState<CloudMessage[]>([]);
  const [text, setText] = useState('');
  const cardRef = useRef<HTMLElement>(null);

  // Ekranga chiqqanda "ko'rildi" deb belgilanadi (hisoblagich uchun).
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          timer = window.setTimeout(() => markViewed(post.id), 700);
        } else if (timer) {
          window.clearTimeout(timer);
          timer = 0;
        }
      },
      { threshold: [0.6] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [post.id]);

  // Izohlar real vaqtda yangilanadi - hamma akkauntga bir xil ko'rinadi.
  useEffect(() => {
    let alive = true;
    fetchCloudComments(post.id)
      .then((list) => {
        if (alive) setComments(list);
      })
      .catch(() => {});
    const unsubscribe = subscribeCloudComments(post.id, (m) => {
      setComments((cs) => (cs.some((x) => x.id === m.id) ? cs : [...cs, m]));
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [post.id]);

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    if (next) addCoins(1);
    else removeCoins(1);
    await updateCloudPostLikes(post.id, next ? 1 : -1).catch(() => {});
    if (next && user) {
      await sendCloudNotification(post.username, user.username, 'like', `${user.username} postingizni yoqtirdi`).catch(() => {});
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || !user) return;
    setText('');
    const optimistic: CloudMessage = {
      id: -Date.now(),
      sender_username: user.username,
      receiver_username: `post:${post.id}`,
      text: value,
      created_at: new Date().toISOString(),
    };
    setComments((cs) => [...cs, optimistic]);
    await addCloudComment(post.id, user.username, value).catch(() => {});
    await sendCloudNotification(post.username, user.username, 'comment', `${user.username} izoh qoldirdi: ${value}`).catch(() => {});
  };

  return (
    <article className="cloud-post card" ref={cardRef}>
      <header className="cloud-head">
        <span className="cloud-avatar">{post.username.charAt(0).toUpperCase()}</span>
        <div className="cloud-user">
          <b>{post.username}</b>
          <span className="time">{timeAgo(post.created_at)}</span>
        </div>
        <span className="cloud-chip">
          <Cloud /> Bulut
        </span>
      </header>

      {media && (
        <div className="cloud-media">
          {isVideo ? (
            <video src={media} controls playsInline preload="metadata" />
          ) : (
            <img src={media} alt="" draggable={false} loading="lazy" />
          )}
        </div>
      )}

      {post.caption && (
        <p className="cloud-caption">
          <b>{post.username}</b> {post.caption}
        </p>
      )}

      <div className="cloud-actions">
        <button type="button" className={`cloud-like${liked ? ' liked' : ''}`} onClick={toggleLike} aria-label="Like">
          <Heart fill={liked ? 'currentColor' : 'none'} /> {likes}
        </button>
        <span className="cloud-comments-count">
          <MessageCircle /> {comments.length}
        </span>
      </div>

      {comments.length > 0 && (
        <div className="cloud-comments">
          {comments.slice(-3).map((c) => (
            <p key={c.id}>
              <b>{c.sender_username}</b> {c.text}
            </p>
          ))}
        </div>
      )}

      <form className="cloud-comment-form" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Izoh yozing..."
          maxLength={500}
          aria-label="Izoh"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
          <Send />
        </button>
      </form>
    </article>
  );
}
