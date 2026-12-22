import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { MediaItem } from '../types';
import '../styles/media-lightbox.css';

interface MediaLightboxProps {
  media: MediaItem;
  onClose: () => void;
}

/** Rasm/videoni qoraytirilgan fonda to'liq ekranda ko'rsatish. */
export function MediaLightbox({ media, onClose }: MediaLightboxProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="lightbox"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Yopish">
        <X />
      </button>
      {media.type === 'video' ? (
        <video src={media.url} controls autoPlay playsInline draggable={false} />
      ) : (
        <img src={media.url} alt="" draggable={false} />
      )}
    </div>,
    document.body
  );
}
