import { useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { getPrefs } from '../lib/usePrefs';
import '../styles/post-video.css';

interface PostVideoProps {
  src: string;
  onDoubleTap: () => void;
}

/** Post ichidagi zamonaviy video pleyer: avtoijro, pauza, ovoz va progress. */
export function PostVideo({ src, onDoubleTap }: PostVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const clickTimer = useRef<number | null>(null);
  const prefs = getPrefs();
  const [paused, setPaused] = useState(!prefs.autoplay);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const handleClick = () => {
    if (clickTimer.current) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = null;
      onDoubleTap();
      return;
    }
    clickTimer.current = window.setTimeout(() => {
      clickTimer.current = null;
      togglePlay();
    }, 240);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  return (
    <div className="post-video">
      <video
        ref={videoRef}
        src={src}
        autoPlay={prefs.autoplay}
        loop
        muted
        playsInline
        preload={prefs.dataSaver ? 'none' : 'metadata'}
        controlsList="nodownload noplaybackrate noremoteplayback"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onClick={handleClick}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration) setProgress((v.currentTime / v.duration) * 100);
        }}
      />
      {paused && (
        <span className="video-play-overlay">
          <Play fill="currentColor" />
        </span>
      )}
      <button
        type="button"
        className="video-sound"
        onClick={toggleMute}
        aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </button>
      <span className="video-progress">
        <i style={{ width: `${progress}%` }} />
      </span>
    </div>
  );
}
