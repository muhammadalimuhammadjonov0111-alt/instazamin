import { useRef, useState } from 'react';
import { Heart, Music, Volume2, VolumeX } from 'lucide-react';
import { updateCloudPostLikes, type CloudPost } from '../lib/cloud';
import { addCoins, removeCoins } from '../lib/useCoins';
import { Avatar } from './Avatar';

/** Supabase'dan kelgan video post - Reels ko'rinishida. */
export function CloudReelCard({ post }: { post: CloudPost }) {
  const media = post.media_url || '';
  const videoRef = useRef<HTMLVideoElement>(null);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(post.likes_count ?? 0);
  const [muted, setMuted] = useState(true);

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    if (next) addCoins(1);
    else removeCoins(1);
    await updateCloudPostLikes(post.id, next ? 1 : -1).catch(() => {});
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
          <button type="button" className="reel-action" onClick={() => setMuted((m) => !m)}>
            <span className="reel-action-icon">{muted ? <VolumeX /> : <Volume2 />}</span>
            <span>{muted ? 'Ovoz' : 'Jim'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
