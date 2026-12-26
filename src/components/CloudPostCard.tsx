import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BadgeCheck, Bookmark, Cloud, Heart, MessageCircle, Reply, Send, Trash2, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/format';
import {
  addCloudComment,
  deleteCloudMessage,
  deleteCloudPost,
  fetchCloudComments,
  fetchSavedPostIds,
  getProfileAvatarMap,
  sendCloudNotification,
  subscribeCloudComments,
  subscribeSavedPosts,
  toggleSavedPost,
  updateCloudPostLikedBy,
  type CloudMessage,
  type CloudPost,
} from '../lib/cloud';
import { sendGiftTo } from '../lib/giftFlow';
import { GiftButton, type GiftDef } from './GiftButton';
import { addCoins, removeCoins } from '../lib/useCoins';
import { bumpQuest } from '../lib/useQuests';
import { markViewed } from '../lib/useViewed';
import { Avatar } from './Avatar';
import { PostOptionsMenu } from './PostOptionsMenu';
import '../styles/cloud-post.css';

/** Supabase bulutidan kelgan post (boshqa shahardagi foydalanuvchi) — real-time. */
export function CloudPostCard({ post }: { post: CloudPost }) {
  const { user } = useAuth();
  const media = post.media_url || post.image || post.video_url || '';
  const isVideo =
    (post.media_type || post.type) === 'video' ||
    /^data:video/.test(media) ||
    /\.(mp4|webm|mov|ogg)(\?|$)/i.test(media);

  const initialLikedBy = Array.isArray(post.liked_by) ? post.liked_by : [];
  const [likedBy, setLikedBy] = useState<string[]>(initialLikedBy);
  const [liked, setLiked] = useState(() => !!user && initialLikedBy.includes(user.username));
  const [likes, setLikes] = useState(post.likes_count ?? initialLikedBy.length);
  const [heartKey, setHeartKey] = useState(0);
  const [comments, setComments] = useState<CloudMessage[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CloudMessage | null>(null);
  const [commentLikes, setCommentLikes] = useState<Record<number, boolean>>({});
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareHint, setShareHint] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  // Video boshqaruvi (brauzer controls o'rniga o'zimizniki)
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoPaused, setVideoPaused] = useState(true);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [offlineBlocked, setOfflineBlocked] = useState(false);

  useEffect(() => {
    const on = () => {
      setIsOnline(true);
      setOfflineBlocked(false);
      const v = videoRef.current;
      if (v && v.paused) {
        v.play().catch(() => {});
        setVideoPaused(false);
      }
    };
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const postUrl = `${window.location.origin}/post/${post.id}`;

  // Muallif avatarlari - profiles jadvalidan (keshlangan).
  useEffect(() => {
    getProfileAvatarMap()
      .then(setAvatars)
      .catch(() => {});
  }, []);

  // Saqlanganlik holati — Supabase'dan (boshqa qurilmada ham bir xil).
  useEffect(() => {
    if (!user?.username) return;
    let alive = true;
    const load = () =>
      fetchSavedPostIds(user.username)
        .then((ids) => {
          if (alive) setSaved(ids.includes(String(post.id)));
        })
        .catch(() => {});
    load();
    const unsub = subscribeSavedPosts(user.username, load);
    return () => {
      alive = false;
      unsub();
    };
  }, [user?.username, post.id]);

  // Izohlar real vaqtda yangilanadi.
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

  // Ko'rilganini belgilash (jami ko'rilganlar hisoblagichi uchun).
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

  // Hashamatli hadya yuborish (3D Royal Luxury oyna).
  const handleGiftSend = async (gift: GiftDef) => {
    if (!user?.username) return;
    await sendGiftTo({ from: user.username, to: post.username, giftName: gift.label, giftCoins: gift.price });
  };

  const toggleLike = async () => {
    if (!user) return;
    const next = likedBy.includes(user.username)
      ? likedBy.filter((u) => u !== user.username)
      : [...likedBy, user.username];
    const nowLiked = next.includes(user.username);
    setLikedBy(next);
    setLiked(nowLiked);
    setLikes(next.length);
    if (nowLiked) {
      addCoins(1);
      bumpQuest('like', 1);
    } else {
      removeCoins(1);
      bumpQuest('like', -1);
    }
    await updateCloudPostLikedBy(post.id, next).catch(() => {});
    if (nowLiked) {
      await sendCloudNotification(post.username, user.username, 'like', `${user.username} postingizni yoqtirdi`).catch(() => {});
    }
  };

  const onDoubleTap = () => {
    setHeartKey((k) => k + 1);
    if (!liked) toggleLike();
  };

  const toggleSave = async () => {
    if (!user?.username) return;
    const next = await toggleSavedPost(user.username, post.id);
    setSaved(next);
    bumpQuest('save', next ? 1 : -1);
  };

  const toggleVideoPlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (offlineBlocked && !navigator.onLine) return;
    if (v.paused) {
      v.play().catch(() => {});
      setVideoPaused(false);
    } else {
      v.pause();
      setVideoPaused(true);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setVideoMuted(v.muted);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setShareHint(true);
      window.setTimeout(() => setShareHint(false), 1600);
    } catch {
      window.prompt('Havolani nusxalang:', postUrl);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const raw = text.trim();
    if (!raw || !user) return;
    const value = replyTo ? `@${replyTo.sender_username} ${raw}` : raw;
    setText('');
    setReplyTo(null);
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

  const removeComment = async (id: number) => {
    if (id < 0) {
      setComments((cs) => cs.filter((c) => c.id !== id));
      return;
    }
    const ok = await deleteCloudMessage(id);
    if (ok) setComments((cs) => cs.filter((c) => c.id !== id));
  };

  const handleDeletePost = async () => {
    const ok = await deleteCloudPost(post.id);
    if (ok) setDeleted(true);
  };

  if (deleted) return null;

  const authorAvatar =
    post.username === user?.username ? user?.avatar || avatars[post.username] || '' : avatars[post.username] || '';

  return (
    <article className="cloud-post card" ref={cardRef}>
      <header className="cloud-head">
        <Avatar user={{ username: post.username, avatar: authorAvatar }} size="sm" />
        <div className="cloud-user">
          <b>{post.username || 'foydalanuvchi'}</b>
          <span className="time">{timeAgo(post.created_at)}</span>
        </div>
        <span className="cloud-chip">
          <Cloud /> Bulut
        </span>
        <PostOptionsMenu
          postId={post.id}
          username={post.username}
          postUrl={postUrl}
          saved={saved}
          onToggleSave={() => void toggleSave()}
          onDelete={() => void handleDeletePost()}
        />
      </header>

      {media && (
        <div className="cloud-media" onDoubleClick={onDoubleTap}>
          {isVideo ? (
            <div className="cloud-video" onClick={toggleVideoPlay}>
              <video
                ref={videoRef}
                src={media}
                loop
                muted
                playsInline
                preload="metadata"
                controlsList="nodownload noplaybackrate noremoteplayback"
                disablePictureInPicture
                onContextMenu={(e) => e.preventDefault()}
                onPlay={() => setVideoPaused(false)}
                onPause={() => setVideoPaused(true)}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (v.duration) {
                    const ratio = v.currentTime / v.duration;
                    setVideoProgress(ratio * 100);
                    if (!navigator.onLine && ratio >= 0.3) {
                      v.pause();
                      setVideoPaused(true);
                      setOfflineBlocked(true);
                    }
                  }
                }}
              />
              {videoPaused && !offlineBlocked && <span className="cloud-video-play" aria-hidden="true" />}
              {offlineBlocked && !isOnline && (
                <div className="video-offline-gate" role="status" aria-live="polite">
                  <div className="video-offline-gate-card">
                    <span className="video-offline-gate-icon"><WifiOff size={22} /></span>
                    <b>Internet kerak</b>
                    <p>🌐 Videoning davomini ko‘rish uchun internetga ulaning</p>
                    <span className="video-offline-gate-hint">Internet yonganda video avtomatik davom etadi</span>
                  </div>
                </div>
              )}
              <button
                type="button"
                className="cloud-video-sound"
                onClick={toggleMute}
                aria-label={videoMuted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
              >
                {videoMuted ? <VolumeX size={18} strokeWidth={1.8} /> : <Volume2 size={18} strokeWidth={1.8} />}
              </button>
              <span className="cloud-video-progress">
                <i style={{ width: `${videoProgress}%` }} />
              </span>
            </div>
          ) : (
            <img src={media} alt="" draggable={false} loading="lazy" />
          )}
          {heartKey > 0 && (
            <div key={heartKey} className="heart-pop show">
              <Heart fill="currentColor" strokeWidth={0} />
              <span className="heart-sparks">
                {Array.from({ length: 14 }, (_, i) => (
                  <i key={i} style={{ '--i': i } as React.CSSProperties} />
                ))}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="cloud-actions">
        <div className="cloud-actions-left">
          <button
            type="button"
            className={`cloud-action-btn${liked ? ' liked' : ''}`}
            onClick={() => void toggleLike()}
            aria-label="Yoqtirish"
          >
            <Heart size={22} strokeWidth={1.8} fill={liked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="cloud-action-btn"
            onClick={() => setCommentsOpen((v) => !v)}
            aria-label="Izohlar"
          >
            <MessageCircle size={22} strokeWidth={1.8} />
          </button>
          <button type="button" className="cloud-action-btn" onClick={() => void copyLink()} aria-label="Ulashish">
            <Send size={22} strokeWidth={1.8} />
          </button>
          <GiftButton className="cloud-action-btn gift-inline" onSend={(gift) => void handleGiftSend(gift)} />
        </div>
        <button
          type="button"
          className={`cloud-action-btn${saved ? ' saved' : ''}`}
          onClick={() => void toggleSave()}
          aria-label="Saqlash"
        >
          <Bookmark size={22} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="cloud-meta">
        <span className="cloud-likes">{likes} ta yoqtirish</span>
        {shareHint && <span className="cloud-share-hint">Havola nusxalandi ✓</span>}
      </div>

      {post.caption && (
        <p className="cloud-caption">
          <b>{post.username || 'foydalanuvchi'}</b> {post.caption}
        </p>
      )}

      {comments.length > 0 && !commentsOpen && (
        <button type="button" className="cloud-view-comments" onClick={() => setCommentsOpen(true)}>
          {comments.length} ta izohni ko&apos;rish
        </button>
      )}

      {commentsOpen && comments.length > 0 && (
        <div className="cloud-comments">
          {comments.slice(-40).map((c) => {
            const isMine = c.sender_username === user?.username;
            const commentLiked = !!commentLikes[c.id];
            return (
              <div className="cloud-comment" key={c.id}>
                <Avatar
                  user={{ username: c.sender_username, avatar: avatars[c.sender_username] || '' }}
                  size="sm"
                />
                <div className="cloud-comment-body">
                  <div className="cloud-comment-top">
                    <b>
                      {c.sender_username}
                      {c.sender_username === 'admin' && <BadgeCheck className="comment-verified" />}
                    </b>
                    <span className="muted">{timeAgo(c.created_at)}</span>
                  </div>
                  <p>{c.text}</p>
                  <div className="cloud-comment-actions">
                    <button type="button" onClick={() => setReplyTo(c)}>
                      <Reply /> Javob berish
                    </button>
                    <button
                      type="button"
                      className={commentLiked ? 'liked' : ''}
                      onClick={() => setCommentLikes((m) => ({ ...m, [c.id]: !m[c.id] }))}
                    >
                      <Heart fill={commentLiked ? 'currentColor' : 'none'} />
                    </button>
                    {isMine && (
                      <button type="button" className="danger" onClick={() => void removeComment(c.id)}>
                        <Trash2 />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {replyTo && (
        <div className="cloud-reply-chip">
          <Reply />
          <span>
            <b>@{replyTo.sender_username}</b> ga javob
          </span>
          <button type="button" onClick={() => setReplyTo(null)} aria-label="Bekor qilish">
            <X />
          </button>
        </div>
      )}

      <form className="cloud-comment-form" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Izoh yozing..."
          maxLength={500}
          aria-label="Izoh"
          onFocus={() => setCommentsOpen(true)}
        />
        <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
          <Send size={18} strokeWidth={1.8} />
        </button>
      </form>
    </article>
  );
}