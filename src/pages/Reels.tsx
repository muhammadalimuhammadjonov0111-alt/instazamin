import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CirclePlus, Heart, Link2, MapPin, MessageCircle, Music, Pause, Play, QrCode, Send, Users } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { MUSIC_TRACKS } from '../data/mockData';
import type { Post } from '../types';
import { Avatar } from '../components/Avatar';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { CommentsSection } from '../components/CommentsSection';
import { Modal } from '../components/Modal';
import { ShareModal } from '../components/ShareModal';
import { WatchParty } from '../components/WatchParty';
import { CloudReelCard } from '../components/CloudReelCard';
import { fetchCloudPosts, type CloudPost } from '../lib/cloud';
import { LiveCounters } from '../components/LiveCounters';
import { getViewedIds, markViewed } from '../lib/useViewed';
import { matchesInterests } from '../lib/useInterests';
import { rewardVideo } from '../lib/useVideoRewards';
import { RadialShare } from '../components/RadialShare';
import { QRModal } from '../components/QRModal';
import { SkeletonReel } from '../components/Skeleton';
import '../styles/reels.css';

/** Vertikal (Reels) lentasi: 9:16 karta, snap-scroll, musiqa diski va yon tugmalar. */
export default function Reels() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [qrPost, setQrPost] = useState<Post | null>(null);
  const [watchPartyOpen, setWatchPartyOpen] = useState(false);
  const [following, setFollowing] = useState<Record<number, boolean>>({});
  const [paused, setPaused] = useState<Record<number, boolean>>({});
  const [viewedIds, setViewedIds] = useState<Set<string | number>>(() => new Set(getViewedIds()));
  const [cloudReels, setCloudReels] = useState<CloudPost[]>([]);

  // Supabase'dagi video postlar ham Reels'da ko'rinadi.
  useEffect(() => {
    fetchCloudPosts()
      .then((list) => setCloudReels(list.filter((c) => c.media_type === 'video')))
      .catch(() => {});
  }, []);
  const [burst, setBurst] = useState<Record<number, number>>({});
  const { showToast } = useToast();
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ posts: Post[] }>('/reels')
      .then((d) => setPosts(Array.isArray(d?.posts) ? d.posts : []))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const like = async (id: number) => {
    setBurst((b) => ({ ...b, [id]: (b[id] || 0) + 1 }));
    try {
      const data = await api<{ liked: boolean; likes: number }>(`/posts/${id}/like`, { method: 'POST' });
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, liked: data.liked, likes: data.likes } : p)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const follow = async (userId: number) => {
    try {
      const data = await api<{ following: boolean }>(`/users/${userId}/follow`, { method: 'POST' });
      setFollowing((f) => ({ ...f, [userId]: data.following }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const copyLink = async (post: Post) => {
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Havola nusxalandi!', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', url);
    }
  };

  const toStory = async (post: Post) => {
    try {
      await api(`/posts/${post.id}/to-story`, { method: 'POST' });
      showToast("Story'ga qo'shildi", 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const savePost = async (post: Post) => {
    try {
      const d = await api<{ saved: boolean }>(`/posts/${post.id}/save`, { method: 'POST' });
      setPosts((ps) => ps.map((x) => (x.id === post.id ? { ...x, saved: d.saved } : x)));
      showToast(d.saved ? 'Saqlandi' : 'Saqlashdan olib tashlandi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const togglePlay = (id: number) => {
    setPaused((p) => ({ ...p, [id]: !p[id] }));
  };

  return (
    <>
      <div className="reels-layout">
      <div className="reels-page">
        <div className="reels-head">
          <h2 className="page-title reels-title">Reels</h2>
          <button
            type="button"
            className="reels-wp-btn"
            onClick={() => setWatchPartyOpen(true)}
            title="Watch Party"
          >
            <Users size={16} /> Watch Party
          </button>
        </div>

        <LiveCounters />

        <div className="reels-feed" ref={feedRef}>
          {loading && <SkeletonReel />}
          {!loading && posts.length === 0 && cloudReels.length === 0 && (
            <div className="home-empty card">
              <h3>Hali Reels joylanmagan</h3>
              <p className="muted">Birinchi bo'lib video yoki rasm joylang!</p>
              <Link to="/create" className="btn-primary">
                Birinchi Reelsni yaratish
              </Link>
            </div>
          )}
          {cloudReels.map((c) => (
            <CloudReelCard key={c.id} post={c} />
          ))}
          {[...posts]
            .sort(
              (a, b) =>
                Number(matchesInterests(`${b.caption} ${b.location}`)) -
                Number(matchesInterests(`${a.caption} ${a.location}`))
            )
            .map((p, i) => {
            const media = p.media.find((m) => m.type === 'video') ?? p.media[0];
            const isVideo = media?.type === 'video';
            const isPaused = !!paused[p.id];
            return (
              <section className="reel-card" key={p.id}>
                {!viewedIds.has(p.id) && <span className="new-label reel-new">YANGI</span>}
                <div className="reel-video-wrap">
                  {isVideo ? (
                    <video
                      src={media.url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={(e) => {
                        const v = e.currentTarget;
                        v.classList.toggle('landscape', v.videoWidth > v.videoHeight);
                      }}
                      onTimeUpdate={(e) => {
                        const v = e.currentTarget;
                        if (!v.duration) return;
                        const percent = (v.currentTime / v.duration) * 100;
                        rewardVideo(p.id, percent);
                        if (percent > 20 && !viewedIds.has(p.id)) {
                          markViewed(p.id);
                          setViewedIds(new Set(getViewedIds()));
                        }
                      }}
                      ref={(el) => {
                        if (!el) return;
                        if (isPaused) el.pause();
                        else el.play().catch(() => {});
                      }}
                    />
                  ) : (
                    media && <img className="reel-media ken-burns" src={media.url} alt="reel" />
                  )}

                  {isPaused && (
                    <span className="reel-paused">
                      <Play />
                    </span>
                  )}
                  {!isVideo && !isPaused && (
                    <span className="reel-anim-badge">
                      <Pause /> animatsiya
                    </span>
                  )}
                </div>

                <div
                  className="reel-heart-layer"
                  onClick={() => togglePlay(p.id)}
                  onDoubleClick={() => like(p.id)}
                  title="Ikki marta bosing - yoqtirish"
                >
                  {burst[p.id] ? (
                    <Heart key={burst[p.id]} className="reel-heart-burst" fill="currentColor" />
                  ) : null}
                </div>

                <div className="reel-overlay">
                  <div className="reel-bottom">
                    <div className="reel-user-row">
                      <Link to={`/profile/${p.username}`}>
                        <Avatar user={p} size="sm" />
                      </Link>
                      <Link to={`/profile/${p.username}`} className="reel-username">
                        {p.username}
                      </Link>
                      <button
                        type="button"
                        className={`reel-follow${following[p.user_id] ? ' following' : ''}`}
                        onClick={() => follow(p.user_id)}
                      >
                        {following[p.user_id] ? 'Kuzatilmoqda' : 'Kuzatish'}
                      </button>
                    </div>
                    {p.caption && <p className="reel-caption">{p.caption}</p>}
                    {p.location && (
                      <span className="reel-location">
                        <MapPin /> {p.location}
                      </span>
                    )}
                    <div className="reel-music">
                      <span className="music-disc">
                        <Music />
                      </span>
                      <span className="music-notes" aria-hidden="true">
                        {[0, 1, 2].map((n) => (
                          <Music key={n} className="note" style={{ '--i': n } as CSSProperties} />
                        ))}
                      </span>
                      <span className="music-name">{MUSIC_TRACKS[i % MUSIC_TRACKS.length]}</span>
                    </div>
                  </div>

                  <div className="reel-rail">
                    <button
                      type="button"
                      className={`reel-action${p.liked ? ' liked' : ''}`}
                      onClick={() => like(p.id)}
                    >
                      <span className="reel-action-icon">
                        <Heart fill={p.liked ? 'currentColor' : 'none'} />
                      </span>
                      <span><AnimatedNumber value={p.likes} /></span>
                    </button>
                    <button type="button" className="reel-action" onClick={() => setCommentsPost(p)}>
                      <span className="reel-action-icon">
                        <MessageCircle />
                      </span>
                      <span><AnimatedNumber value={p.comments} /></span>
                    </button>
                    <RadialShare
                      className="reel-action"
                      title="Ulashish"
                      trigger={
                        <>
                          <span className="reel-action-icon">
                            <Send />
                          </span>
                          <span>Ulashish</span>
                        </>
                      }
                      items={[
                        { key: 'direct', label: 'Direct', icon: Send, tone: 'direct', onClick: () => setSharePost(p) },
                        { key: 'copy', label: 'Havolani nusxalash', icon: Link2, tone: 'copy', onClick: () => copyLink(p) },
                        { key: 'story', label: "Story'ga qo'shish", icon: CirclePlus, tone: 'story', onClick: () => toStory(p) },
                        { key: 'qr', label: 'QR-kod', icon: QrCode, tone: 'qr', onClick: () => setQrPost(p) },
                        { key: 'save', label: 'Saqlash', icon: Bookmark, tone: 'save', onClick: () => savePost(p) },
                      ]}
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
      </div>

      {watchPartyOpen && (
        <Modal className="watch-party-modal" onClose={() => setWatchPartyOpen(false)}>
          <WatchParty />
        </Modal>
      )}

      {commentsPost && (
        <Modal onClose={() => setCommentsPost(null)}>
          <h3>Izohlar</h3>
          <CommentsSection postId={commentsPost.id} />
        </Modal>
      )}
      {sharePost && <ShareModal postId={sharePost.id} onClose={() => setSharePost(null)} />}
      {qrPost && (
        <QRModal
          url={`${window.location.origin}/post/${qrPost.id}`}
          title="Reel QR-kodi"
          subtitle="Reelni ulashish uchun skanerlang"
          onClose={() => setQrPost(null)}
        />
      )}
    </>
  );
}
