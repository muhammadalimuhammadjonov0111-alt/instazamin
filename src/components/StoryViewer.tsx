import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Flame, Heart, Laugh, ThumbsUp, X } from 'lucide-react';
import { api } from '../api/client';
import { useBloomOrigin } from '../lib/useBloomOrigin';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../lib/format';
import type { StoryGroup } from '../types';
import { Avatar } from './Avatar';
import '../styles/stories.css';

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroup: number;
  onClose: () => void;
}

interface ViewerIndex {
  gi: number;
  si: number;
}

interface FloatingEmoji {
  id: number;
  icon: 'flame' | 'heart' | 'laugh' | 'clap';
  left: number;
}

/** Tezkor reaksiyalar - emoji o'rniga lucide ikonkalari. */
const QUICK_REACTIONS = [
  { key: 'flame', Icon: Flame },
  { key: 'heart', Icon: Heart },
  { key: 'laugh', Icon: Laugh },
  { key: 'clap', Icon: ThumbsUp },
] as const;

const STORY_DURATION = 5000;

/** To'liq ekranli story ko'ruvchi: progress bar, pauza, tezkor emoji reaksiyalar. */
export function StoryViewer({ groups, initialGroup, onClose }: StoryViewerProps) {
  const firstUnseen = groups[initialGroup]?.stories.findIndex((s) => !s.seen) ?? 0;
  const [index, setIndex] = useState<ViewerIndex>({
    gi: initialGroup,
    si: firstUnseen > 0 ? firstUnseen : 0,
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState('');
  const [floats, setFloats] = useState<FloatingEmoji[]>([]);
  const pausedRef = useRef(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const origin = useBloomOrigin(shellRef);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const { showToast } = useToast();

  const closeAnimated = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(onClose, 320);
  };

  const group = groups[index.gi];
  const story = group?.stories[index.si];

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const next = () => {
    if (!group) return closeAnimated();
    if (index.si < group.stories.length - 1) setIndex({ gi: index.gi, si: index.si + 1 });
    else if (index.gi < groups.length - 1) setIndex({ gi: index.gi + 1, si: 0 });
    else closeAnimated();
  };

  const prev = () => {
    if (index.si > 0) setIndex({ gi: index.gi, si: index.si - 1 });
    else if (index.gi > 0) {
      const prevGroup = groups[index.gi - 1];
      setIndex({ gi: index.gi - 1, si: prevGroup.stories.length - 1 });
    }
  };

  useEffect(() => {
    if (!story) {
      closeAnimated();
      return;
    }
    // Highlight (sun'iy story, id < 0) uchun serverga so'rov yubormaymiz.
    if (story.id > 0) api(`/stories/${story.id}/view`, { method: 'POST' }).catch(() => {});
    setProgress(0);

    let raf = 0;
    let remaining = STORY_DURATION;
    let last: number | null = null;
    const tick = (ts: number) => {
      if (pausedRef.current) {
        last = ts;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (last === null) last = ts;
      remaining -= ts - last;
      last = ts;
      setProgress(Math.min(1, 1 - remaining / STORY_DURATION));
      if (remaining <= 0) {
        next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index.gi, index.si]);

  if (!group || !story) return null;

  const addReaction = (icon: FloatingEmoji['icon']) => {
    const id = Date.now() + Math.random();
    setFloats((f) => [...f, { id, icon, left: 40 + Math.random() * 30 }]);
    window.setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1100);
  };

  const like = async () => {
    if (story.id < 0) return;
    try {
      await api(`/stories/${story.id}/like`, { method: 'POST' });
      showToast('Yoqtirildi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const sendReply = async (e: FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || story.id < 0) return;
    setReply('');
    try {
      await api(`/stories/${story.id}/reply`, { method: 'POST', body: { text } });
      showToast('Javob yuborildi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  return (
    <div className={`story-overlay${closing ? ' closing' : ''}`}>
      <div className="story-shell" ref={shellRef} style={origin}>
        <div className="story-progress">
          {group.stories.map((_, i) => (
            <span key={i} className={i < index.si ? 'done' : i === index.si ? 'active' : ''}>
              <i style={i === index.si ? { width: `${progress * 100}%` } : undefined} />
            </span>
          ))}
        </div>

        <header className="story-head">
          <Avatar user={group.user} size="sm" />
          <b>{group.user.username}</b>
          <span className="muted">{story.created_at ? timeAgo(story.created_at) : ''}</span>
          <button type="button" className="story-close" onClick={closeAnimated} aria-label="Yopish">
            <X />
          </button>
        </header>

        <div
          className="story-body"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          {/\.(mp4|webm|mov|ogg)(\?|$)/i.test(story.image) ? (
            <video src={story.image} autoPlay muted loop playsInline draggable={false} />
          ) : (
            <img src={story.image} alt="story" draggable={false} />
          )}
          {story.text && <div className="story-text">{story.text}</div>}
          <button type="button" className="story-nav prev" onClick={prev} aria-label="Oldingi" />
          <button type="button" className="story-nav next" onClick={next} aria-label="Keyingi" />
        </div>

        <div className="story-floats" aria-hidden="true">
          {floats.map((f) => {
            const Item = QUICK_REACTIONS.find((q) => q.key === f.icon)?.Icon ?? Heart;
            return (
              <span key={f.id} className={`story-float ${f.icon}`} style={{ left: `${f.left}%` }}>
                <Item />
              </span>
            );
          })}
        </div>

        <footer className="story-foot">
          <div className="story-reactions">
            {QUICK_REACTIONS.map(({ key, Icon }) => (
              <button type="button" key={key} onClick={() => addReaction(key)} aria-label={key}>
                <Icon />
              </button>
            ))}
          </div>
          <div className="story-reply-row">
            <form className="story-reply-form" onSubmit={sendReply}>
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Javob yozing..."
                maxLength={500}
              />
            </form>
            <button type="button" className="story-like" onClick={like} title="Yoqtirish">
              <Heart fill="currentColor" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
