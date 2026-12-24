import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, ChevronLeft, ChevronRight, CirclePlus, Flag, Flame, Gift, Laugh, Link2, Lock, MapPin, Maximize2, Music, QrCode, Rocket, Send, Smile, Star, ThumbsUp, UserMinus } from 'lucide-react';
import { RiSendInsFill } from 'react-icons/ri';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../lib/format';
import type { MediaItem, Post } from '../types';
import { Avatar } from './Avatar';
import { CommentsSection } from './CommentsSection';
import { ArchiveIcon, CommentIcon, HeartIcon, SaveIcon, TrashIcon } from './Icon';
import { ShareModal } from './ShareModal';
import { ReportModal } from './ReportModal';
import { RoleBadge } from './RoleBadge';
import { MarketBadge } from './MarketBadge';
import { isDoubleCoins } from '../lib/useMarket';
import { AnimatedNumber } from './AnimatedNumber';
import { useReveal } from '../lib/useReveal';
import { useSpotlight } from '../lib/useSpotlight';
import { markViewed, useViewed } from '../lib/useViewed';
import '../styles/spotlight.css';
import { addCoins, removeCoins } from '../lib/useCoins';
import { refreshQuestCounters } from '../lib/useQuests';
import { RadialShare } from './RadialShare';
import { QRModal } from './QRModal';
import { GiftButton, type GiftDef } from './GiftButton';
import { sendGiftTo } from '../lib/giftFlow';
import { PostVideo } from './PostVideo';
import { MediaLightbox } from './MediaLightbox';
import { PostMenu } from './PostMenu';
import '../styles/post.css';

interface PostCardProps {
  post: Post;
  onRemoved?: (id: number) => void;
  top?: boolean;
}

const QUICK_REACTIONS = [
  { key: 'heart', label: 'Yoqtirish', Icon: HeartIcon, tone: '#ff4d6d' },
  { key: 'fire', label: 'Olov', Icon: Flame, tone: '#fb923c' },
  { key: 'laugh', label: 'Kulgi', Icon: Laugh, tone: '#facc15' },
  { key: 'wow', label: 'Voy', Icon: Smile, tone: '#38bdf8' },
  { key: 'clap', label: 'Qarsak', Icon: ThumbsUp, tone: '#a855f7' },
  { key: 'rocket', label: 'Raketa', Icon: Rocket, tone: '#34d399' },
];

/** Lenta uchun post kartochkasi: karusel, like, izohlar, saqlash, ulashish. */
export function PostCard({ post, onRemoved, top = false }: PostCardProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const viewed = useViewed(post.id);
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [saved, setSaved] = useState(post.saved);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [reaction, setReaction] = useState<string | null>(null);
  const [reactOpen, setReactOpen] = useState(false);
  const reactTimer = useRef<number | null>(null);
  const likeRef = useRef<HTMLButtonElement>(null);
  const [giftBurst, setGiftBurst] = useState<GiftDef | null>(null);
  const [giftCount, setGiftCount] = useState(0);
  const unlockMs = post.unlock_at ? new Date(`${post.unlock_at.replace(' ', 'T')}Z`).getTime() : 0;
  const [nowTs, setNowTs] = useState(() => Date.now());
  const capsuleLocked = unlockMs > nowTs;
  useEffect(() => {
    if (viewed) return;
    const el = revealRef.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
          timer = window.setTimeout(() => markViewed(post.id), 900);
        } else if (timer) {
          window.clearTimeout(timer);
          timer = 0;
        }
      },
      { threshold: [0.7] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [post.id, viewed]);

  useEffect(() => {
    if (!capsuleLocked) return;
    const t = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [capsuleLocked]);
  const revealRef = useReveal<HTMLElement>();
  const spotlightRef = useSpotlight<HTMLElement>();
  const setArticleRef = (el: HTMLElement | null) => {
    revealRef.current = el;
    spotlightRef.current = el;
  };
  const [mediaIndex, setMediaIndex] = useState(0);
  const [heartKey, setHeartKey] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [btnBurst, setBtnBurst] = useState(0);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);
  const [quickText, setQuickText] = useState('');
  const [extraComments, setExtraComments] = useState<{ id: number; username: string; text: string }[]>([]);
  const [commentsCount, setCommentsCount] = useState(post.comments);

  const media = post.media.length ? post.media : [];
  const isOwn = post.user_id === user?.id;

  const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Xatolik');

  const toggleLike = async () => {
    try {
      const data = await api<{ liked: boolean; likes: number }>(`/posts/${post.id}/like`, { method: 'POST' });
      setLiked(data.liked);
      setLikes(data.likes);
      const r = likeRef.current?.getBoundingClientRect();
      const origin = r ? { x: r.left + r.width / 2, y: r.top } : undefined;
      refreshQuestCounters();
      if (data.liked) {
        addCoins(isDoubleCoins() ? 2 : 1, origin);
      } else {
        removeCoins(1, origin);
      }
    } catch (err) {
      showToast(errorText(err));
    }
  };

  const handleDoubleTap = () => {
    setHeartKey((k) => k + 1);
    setPulseKey((k) => k + 1);
    if (!liked) toggleLike();
  };

  const handleLikeClick = () => {
    setBtnBurst((b) => b + 1);
    toggleLike();
  };

  const toggleSave = async () => {
    try {
      const data = await api<{ saved: boolean }>(`/posts/${post.id}/save`, { method: 'POST' });
      setSaved(data.saved);
      refreshQuestCounters();
      showToast(data.saved ? 'Saqlandi' : 'Saqlashdan olib tashlandi');
    } catch (err) {
      showToast(errorText(err));
    }
  };

  const archive = async () => {
    try {
      const data = await api<{ archived: boolean }>(`/posts/${post.id}/archive`, { method: 'POST' });
      showToast(data.archived ? 'Arxivlandi' : 'Arxivdan qaytarildi');
      onRemoved?.(post.id);
    } catch (err) {
      showToast(errorText(err));
    }
  };

  const remove = async () => {
    if (!window.confirm("Postni o'chirishni xohlaysizmi?")) return;
    try {
      await api(`/posts/${post.id}`, { method: 'DELETE' });
      showToast("Post o'chirildi");
      onRemoved?.(post.id);
    } catch (err) {
      showToast(errorText(err));
    }
  };

  const scrollMedia = (dir: number) => {
    const el = mediaRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  const postUrl = `${window.location.origin}/post/${post.id}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      showToast('Havola nusxalandi!', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', postUrl);
    }
  };

  const toStory = async () => {
    try {
      await api(`/posts/${post.id}/to-story`, { method: 'POST' });
      showToast("Story'ga qo'shildi", 'success');
    } catch (err) {
      showToast(errorText(err), 'error');
    }
  };

  const unfollow = async () => {
    try {
      const data = await api<{ following: boolean }>(`/users/${post.user_id}/follow`, { method: 'POST' });
      showToast(data.following ? 'Yana kuzatilmoqda' : "Kuzatish to'xtatildi");
    } catch (err) {
      showToast(errorText(err), 'error');
    }
  };

  const blockUser = async () => {
    try {
      const data = await api<{ blocked: boolean }>(`/users/${post.user_id}/block`, { method: 'POST' });
      showToast(data.blocked ? 'Foydalanuvchi bloklandi' : 'Blokdan chiqarildi');
      if (data.blocked) onRemoved?.(post.id);
    } catch (err) {
      showToast(errorText(err), 'error');
    }
  };

  const submitQuickComment = async (e: FormEvent) => {
    e.preventDefault();
    const value = quickText.trim();
    if (!value) return;
    setQuickText('');
    try {
      const data = await api<{ comment: { id: number; text: string; username: string } }>(
        `/posts/${post.id}/comments`,
        { method: 'POST', body: { text: value } }
      );
      setExtraComments((cs) => [
        ...cs,
        { id: data.comment.id, username: data.comment.username, text: data.comment.text },
      ]);
      setCommentsCount((n) => n + 1);
    } catch (err) {
      setQuickText(value);
      showToast(errorText(err), 'error');
    }
  };

  const shareItems = [
    { key: 'direct', label: 'Direct orqali yuborish', icon: RiSendInsFill, tone: 'direct', onClick: () => setShareOpen(true) },
    { key: 'copy', label: 'Havolani nusxalash', icon: Link2, tone: 'copy', onClick: copyLink },
    { key: 'story', label: "Story'ga qo'shish", icon: CirclePlus, tone: 'story', onClick: toStory },
    { key: 'qr', label: 'QR-kod', icon: QrCode, tone: 'qr', onClick: () => setQrOpen(true) },
    { key: 'save', label: 'Saqlash', icon: Bookmark, tone: 'save', onClick: toggleSave },
  ];

  const openReactions = () => {
    if (reactTimer.current) window.clearTimeout(reactTimer.current);
    reactTimer.current = window.setTimeout(() => setReactOpen(true), 350);
  };
  const closeReactions = () => {
    if (reactTimer.current) window.clearTimeout(reactTimer.current);
    reactTimer.current = window.setTimeout(() => setReactOpen(false), 250);
  };

  return (
    <article className="post card" ref={setArticleRef}>
      <header className="post-head">
        <Link to={`/profile/${post.username ?? 'foydalanuvchi'}`}>
          <Avatar
            user={post.user_id === user?.id && user ? { ...post, avatar: user.avatar } : post}
            size="sm"
          />
        </Link>
        <div className="post-user">
          <span className="post-name-line">
            <Link className="username" to={`/profile/${post.username ?? 'foydalanuvchi'}`}>
              {post.username}
            </Link>
            <RoleBadge role={post.role} />
            {post.user_id === user?.id && <MarketBadge />}
            {!!post.is_sponsored && <span className="sponsored-chip">Rasmiy</span>}
          </span>
          <span className="time">
            {viewed ? (
              <span className="seen-label">
                <Check /> Ko&apos;rildi
              </span>
            ) : (
              <span className="new-label">YANGI</span>
            )}
            {post.location ? (
              <>
                <MapPin /> {post.location}
              </>
            ) : (
              timeAgo(post.created_at)
            )}
          </span>
        </div>
        <div className="post-head-actions">
          {isOwn && (
            <>
              <button type="button" className="icon-btn" title="Arxivlash" onClick={archive}>
                <ArchiveIcon />
              </button>
              <button type="button" className="icon-btn" title="O'chirish" onClick={remove}>
                <TrashIcon />
              </button>
            </>
          )}
          <PostMenu
            postUrl={postUrl}
            saved={saved}
            onSave={toggleSave}
            onUnfollow={!isOwn ? unfollow : undefined}
            onBlock={!isOwn ? blockUser : undefined}
            onReport={() => setReportOpen(true)}
          />
        </div>
      </header>

      <div className={`post-media-wrap${capsuleLocked ? ' capsule-locked' : ''}`}>
        {top && (
          <span className="top-ribbon">
            <Star fill="currentColor" /> TOP #1
          </span>
        )}
        {giftBurst && (
          <span className="post-gift-burst" key={giftCount} style={{ color: giftBurst.tone }}>
            <giftBurst.Icon />
          </span>
        )}
        <div
          className="post-media"
          ref={mediaRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setMediaIndex(Math.round(el.scrollLeft / (el.clientWidth || 1)));
          }}
        >
          {media.map((m, i) =>
            m.type === 'video' ? (
              <PostVideo key={i} src={m.url} onDoubleTap={handleDoubleTap} />
            ) : (
              <img
                key={i}
                className="media-item"
                src={m.url}
                alt={`post media ${i + 1}`}
                loading="lazy"
                draggable={false}
                onDoubleClick={handleDoubleTap}
              />
            )
          )}
        </div>
        {pulseKey > 0 && <span key={pulseKey} className="media-pulse" aria-hidden="true" />}
        {heartKey > 0 && (
          <div key={heartKey} className="heart-pop show">
            <HeartIcon fill="currentColor" strokeWidth={0} />
            <span className="heart-sparks">
              {Array.from({ length: 8 }, (_, i) => (
                <i key={i} style={{ '--i': i } as CSSProperties} />
              ))}
            </span>
          </div>
        )}
        {capsuleLocked && (
          <div className="capsule-overlay">
            <span className="capsule-lock">
              <Lock />
            </span>
            <b>Vaqt kapsulasi</b>
            <span className="capsule-timer">
              {String(Math.floor(Math.max(0, Math.ceil((unlockMs - nowTs) / 1000)) / 60)).padStart(2, '0')}:
              {String(Math.max(0, Math.ceil((unlockMs - nowTs) / 1000)) % 60).padStart(2, '0')}
            </span>
            <small>Ochilishga qolgan vaqt</small>
          </div>
        )}
        {media.length > 1 && (
          <>
            <button type="button" className="car-prev" onClick={() => scrollMedia(-1)} aria-label="Oldingi">
              <ChevronLeft />
            </button>
            <button type="button" className="car-next" onClick={() => scrollMedia(1)} aria-label="Keyingi">
              <ChevronRight />
            </button>
            <div className="car-dots">
              {media.map((_, i) => (
                <span key={i} className={`dot${i === mediaIndex ? ' active' : ''}`} />
              ))}
            </div>
          </>
        )}
        {media[mediaIndex] && (
          <button
            type="button"
            className="media-zoom-btn"
            onClick={() => setLightbox(media[mediaIndex])}
            aria-label="To'liq ekranda ko'rish"
          >
            <Maximize2 />
          </button>
        )}
      </div>

      <div className="post-actions">
        <div className="like-wrap" onMouseEnter={openReactions} onMouseLeave={closeReactions}>
          <button
            type="button"
            ref={likeRef}
            className={`icon-btn like-btn${liked ? ' liked' : ''}`}
            title="Yoqtirish"
            onClick={handleLikeClick}
          >
            <HeartIcon />
            {btnBurst > 0 && (
              <span key={btnBurst} className="like-sparks">
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i} style={{ '--i': i } as CSSProperties} />
                ))}
              </span>
            )}
          </button>
          {reactOpen && (
            <div className="quick-reactions">
              {QUICK_REACTIONS.map((r, i) => {
                const Icon = r.Icon;
                return (
                  <button
                    key={r.key}
                    type="button"
                    className={`qr-btn${reaction === r.key ? ' active' : ''}`}
                    style={{ '--tone': r.tone, '--i': i } as CSSProperties}
                    title={r.label}
                    onClick={() => {
                      setReaction(r.key);
                      setReactOpen(false);
                      if (r.key === 'heart' && !liked) toggleLike();
                    }}
                  >
                    <Icon />
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <button type="button" className="icon-btn" title="Izohlar" onClick={() => setCommentsOpen((v) => !v)}>
          <CommentIcon />
        </button>
        <RadialShare title="Ulashish" trigger={<RiSendInsFill size={22} />} items={shareItems} />
        <GiftButton
          onSend={(gift) => {
            setGiftBurst(gift);
            setGiftCount((n) => n + 1);
            window.setTimeout(() => setGiftBurst(null), 1500);
            if (user?.username) {
              void sendGiftTo({ from: user.username, to: post.username, giftName: gift.label, giftCoins: gift.price });
            }
          }}
        />
        {!isOwn && (
          <button type="button" className="icon-btn" title="Shikoyat qilish" onClick={() => setReportOpen(true)}>
            <Flag />
          </button>
        )}
        <button
          type="button"
          className={`icon-btn save-btn${saved ? ' saved' : ''}`}
          title="Saqlash"
          onClick={toggleSave}
          style={{ marginLeft: 'auto' }}
        >
          <SaveIcon />
        </button>
      </div>

      <div className="post-body">
        <span className="likes-count"><AnimatedNumber value={likes} /> ta yoqtirish</span>
        {giftCount > 0 && (
          <span className="post-gifts">
            <Gift /> {giftCount} ta sovg'a yuborildi
          </span>
        )}
        {reaction && (
          <span className="reaction-chip">
            {(() => {
              const r = QUICK_REACTIONS.find((x) => x.key === reaction);
              if (!r) return null;
              const Icon = r.Icon;
              return (
                <>
                  <Icon style={{ color: r.tone }} /> {r.label}
                </>
              );
            })()}
          </span>
        )}
        {post.caption && (
          <p className="caption">
            <b>{post.username ?? 'foydalanuvchi'}</b>
            {post.caption}
          </p>
        )}
        {post.music && (
          <span className="post-music">
            <Music /> {post.music}
          </span>
        )}
        {post.recentComments?.map((c) => (
          <p className="caption recent-comment" key={c.id}>
            <b>{c.username ?? 'foydalanuvchi'}</b>
            {c.text}
          </p>
        ))}
        {extraComments.map((c) => (
          <p className="caption recent-comment" key={`x-${c.id}`}>
            <b>{c.username ?? 'foydalanuvchi'}</b>
            {c.text}
          </p>
        ))}
        {commentsCount > 0 && (
          <button type="button" className="view-comments" onClick={() => setCommentsOpen((v) => !v)}>
            Barcha {commentsCount} ta izohni ko&apos;rish
          </button>
        )}
        {commentsOpen && <CommentsSection postId={post.id} />}
        <form className="quick-comment" onSubmit={submitQuickComment}>
          <input
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Izoh qoldiring..."
            maxLength={500}
            aria-label="Tezkor izoh"
          />
          {quickText.trim() && (
            <button type="submit" aria-label="Joylashtirish">
              <Send />
            </button>
          )}
        </form>
      </div>

      {shareOpen && <ShareModal postId={post.id} onClose={() => setShareOpen(false)} />}
      {qrOpen && (
        <QRModal url={postUrl} title="Post QR-kodi" subtitle="Postni ulashish uchun skanerlang" onClose={() => setQrOpen(false)} />
      )}
      {reportOpen && <ReportModal postId={post.id} onClose={() => setReportOpen(false)} />}
      {lightbox && <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />}
    </article>
  );
}
