import type { MediaItem } from '../types';
import '../styles/media-thumb.css';

interface MediaThumbProps {
  media?: MediaItem;
  alt?: string;
}

/** Grid uchun kichik media: rasm yoki video (jim, birinchi kadr). */
export function MediaThumb({ media, alt = 'post' }: MediaThumbProps) {
  if (!media) return <span className="media-thumb-empty" />;
  if (media.type === 'video') {
    return <video className="media-thumb" src={media.url} muted playsInline preload="metadata" draggable={false} />;
  }
  return <img className="media-thumb" src={media.url} alt={alt} loading="lazy" draggable={false} />;
}
