import { useRef, useState } from 'react';
import { Heart, Music, Volume2, VolumeX } from 'lucide-react';
import { updateCloudPostLikedBy, type CloudPost } from '../lib/cloud';
import { sendGiftTo } from '../lib/giftFlow';
import { GiftButton, type GiftDef } from './GiftButton';
import { useAuth } from '../context/AuthContext';
import { addCoins, removeCoins } from '../lib/useCoins';
import { Avatar } from './Avatar';

/** Supabase'dan kelgan video post - Reels ko'rinishida. */
export function CloudReelCard({ post }: { post: CloudPost }) {
  const media = post.media_url || '';
  const videoRef = useRef<HTMLVideoElement>(null);
  const { user } = useAuth();
  const initialLikedBy = Array.isArray(post.liked_by) ? post.liked_by : [];
  const [likedBy, setLikedBy] = useState<string[]>(initialLikedBy);
  const [liked, setLiked] = useState(() => !!user && initialLikedBy.includes(user.username));
  const [likes, setLikes] = useState(post.likes_count ?? initialLikedBy.length);
  const [muted, setMuted] = useState(true);

  const toggleLike = async () => {
    if (!user) return;
    const next = likedBy.includes(user.username)
      ? likedBy.filter((u) => u !== user.username)
      : [...likedBy, user.username];
    setLikedBy(next);
    setLiked(next.includes(user.username));
    setLikes(next.length);
    if (next.includes(user.username)) addCoins(1);
    else removeCoins(1);
    await updateCloudPostLikedBy(post.id, next).catch(() => {});
  };

  return (
    <section className="reel-card cloud-reel">
      <div className="reel-video-wrap">
        <video
          ref={videoRef}
          src={media}
          autoPlay
          muted={muted}
          loop
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            v.classList.toggle('landscape', v.videoWidth > v.videoHeight);
          }}
          onClick={() => {
            const v = videoRef.current;
            if (!v) return;
            if (v.paused) v.play().catch(() => {});
            else v.pause();
          }}
        />
      </div>

      <div className="reel-overlay">
        <div className="reel-bottom">
          <div className="reel-user-row">
            <Avatar user={{ username: post.username, avatar: '' }} size="sm" />
            <span className="reel-username">{post.username}</span>
            <span className="reel-follow-cloud">Bulut</span>
          </div>
          {post.caption && <p className="reel-caption">{post.caption}</p>}
          <div className="reel-music">
            <span className="music-disc">
              <Music />
            </span>
            <span className="music-name">InstaZamin · Bulut</span>
          </div>
        </div>

        <div className="reel-rail">
          <button type="button" className={`reel-action${liked ? ' liked' : ''}`} onClick={toggleLike}>
            <span className="reel-action-icon">
              <Heart fill={liked ? 'currentColor' : 'none'} />
            </span>
            <span>{likes}</span>
          </button>
          <GiftButton
            className="reel-gift-btn"
            onSend={(gift: GiftDef) => {
              if (user?.username) {
                void sendGiftTo({ from: user.username, to: post.username, giftName: gift.label, giftCoins: gift.price });
              }
            }}
          />
          <button type="button" className="reel-action" onClick={() => setMuted((m) => !m)}>
            <span className="reel-action-icon">{muted ? <VolumeX /> : <Volume2 />}</span>
            <span>{muted ? 'Ovoz' : 'Jim'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
