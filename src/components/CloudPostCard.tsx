import { useState } from 'react';
import { Cloud, Heart } from 'lucide-react';
import { updateCloudPostLikes, type CloudPost } from '../lib/cloud';
import { addCoins, removeCoins } from '../lib/useCoins';
import { timeAgo } from '../lib/format';
import '../styles/cloud-post.css';

/** Supabase bulutidan kelgan post (boshqa shahardagi foydalanuvchi). */
export function CloudPostCard({ post }: { post: CloudPost }) {
  const media = post.media_url || '';
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(post.likes_count ?? 0);

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    if (next) addCoins(1);
    else removeCoins(1);
    await updateCloudPostLikes(post.id, next ? 1 : -1).catch(() => {});
  };
  const isVideo = /^data:video/.test(media) || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(media);

  return (
    <article className="cloud-post card">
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
      </div>
    </article>
  );
}
