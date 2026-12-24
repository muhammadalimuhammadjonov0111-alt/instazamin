import { useRef, useState, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, Plus } from 'lucide-react';
import { useLang } from '../lib/useLanguage';
import { useCloseFriends } from '../lib/useCloseFriends';
import { isDemoUser } from '../lib/demoUsers';
import type { StoryGroup } from '../types';
import { Avatar } from './Avatar';
import '../styles/stories.css';

interface StoriesBarProps {
  groups: StoryGroup[];
  onOpen: (groupIndex: number) => void;
  onAdd: () => void;
}

/** Smoothstep: k * k * (3 - 2k) */
function smoothstep(k: number) {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
}

const MAGNET_RADIUS = 160;
const MAGNET_MAX = 0.3;

/** Lenta tepasidagi story halqalari - "magnitli" kattalashish bilan. */
export function StoriesBar({ groups, onOpen, onAdd }: StoriesBarProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const { t } = useLang();
  const navigate = useNavigate();
  const { friends: closeFriends } = useCloseFriends();

  // Soxta demo akkauntlarning story'lari ko'rsatilmaydi.
  const realGroups = groups
    .map((g, origIndex) => ({ g, origIndex }))
    .filter(({ g }) => !isDemoUser(g.user?.username));

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    if (!row) return;
    const rowRect = row.getBoundingClientRect();
    const x = e.clientX - rowRect.left + row.scrollLeft;
    row.querySelectorAll<HTMLElement>('.story-item').forEach((item) => {
      const center = item.offsetLeft + item.offsetWidth / 2;
      const influence = smoothstep(1 - Math.abs(x - center) / MAGNET_RADIUS);
      item.style.transform = `scale(${(1 + MAGNET_MAX * influence).toFixed(3)}) translateY(${(-6 * influence).toFixed(1)}px)`;
      item.style.zIndex = String(Math.round(influence * 10));
    });
  };

  const onPointerLeave = () => {
    rowRef.current?.querySelectorAll<HTMLElement>('.story-item').forEach((item) => {
      item.style.transform = '';
      item.style.zIndex = '';
    });
  };

  return (
    <div
      className="stories-bar magnetic"
      ref={rowRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <button type="button" className="story-item" onClick={onAdd}>
        <span className="story-ring add-ring">
          <Plus />
        </span>
        <span className="story-name">{t('stories.yours')}</span>
      </button>

      {/* Platformaning o'z rasmiy akkaunti */}
      <button type="button" className="story-item official-story" onClick={() => navigate('/profile/instazamin')}>
        <span className="story-ring official-ring">
          <Avatar user={{ username: 'instazamin', avatar: '' }} size="md" />
          <span className="official-tick" aria-label="Rasmiy akkaunt">
            <BadgeCheck />
          </span>
        </span>
        <span className="story-name">InstaZamin</span>
      </button>

      {realGroups.map(({ g, origIndex }) => {
        const unseen = g.stories.some((s) => !s.seen);
        const owner = g.user ?? { id: origIndex, username: 'foydalanuvchi', avatar: '' };
        return (
          <button type="button" className="story-item" key={owner.id} onClick={() => onOpen(origIndex)}>
            <span className={`story-ring ${unseen ? 'unseen' : 'seen'}${closeFriends.includes(owner.username) ? ' close' : ''}`}>
              <Avatar user={owner} size="md" />
            </span>
            <span className="story-name">{owner.username}</span>
          </button>
        );
      })}
    </div>
  );
}
