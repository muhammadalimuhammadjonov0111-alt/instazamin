import { useRef, useState, type PointerEvent } from 'react';
import { useLang } from '../lib/useLanguage';
import { useCloseFriends } from '../lib/useCloseFriends';
import { Mic, Plus } from 'lucide-react';
import type { StoryGroup } from '../types';
import { Avatar } from './Avatar';
import { LiveViewer, type LiveItem } from './LiveViewer';
import { AudioRoomModal, type AudioRoom } from './AudioRoomModal';
import '../styles/stories.css';

interface StoriesBarProps {
  groups: StoryGroup[];
  onOpen: (groupIndex: number) => void;
  onAdd: () => void;
}

const AUDIO_ROOMS: AudioRoom[] = [
  {
    id: 1,
    title: 'Toshkent kechki suhbati',
    listeners: 342,
    speakers: [
      { id: 1, username: 'aziz', name: 'Aziz', avatar: '/mock/avatar-sardor.jpg' },
      { id: 2, username: 'madina', name: 'Madina', avatar: '/mock/avatar-madina.jpg' },
      { id: 3, username: 'zamin', name: 'Zamin', avatar: '/mock/avatar-demo.jpg' },
      { id: 4, username: 'nilufar', name: 'Nilufar', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=70' },
      { id: 5, username: 'dilshod', name: 'Dilshod', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&h=200&q=70' },
    ],
  },
  {
    id: 2,
    title: 'Yangi musiqa va yangiliklar',
    listeners: 189,
    speakers: [
      { id: 6, username: 'sardor', name: 'Sardor', avatar: '/mock/avatar-sardor.jpg' },
      { id: 7, username: 'kamola', name: 'Kamola', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&h=200&q=70' },
      { id: 8, username: 'otabek', name: 'Otabek', avatar: '/mock/avatar-demo.jpg' },
      { id: 9, username: 'umida', name: 'Umida', avatar: '/mock/avatar-madina.jpg' },
    ],
  },
];

/** Smoothstep: k * k * (3 - 2k) */
function smoothstep(k: number) {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
}

const MAGNET_RADIUS = 160;
const MAGNET_MAX = 0.3;

const LIVES: LiveItem[] = [
  {
    id: 1,
    name: 'tashkent_vibe',
    avatar: '/mock/avatar-madina.jpg',
    title: "Toshkentda kechki sayr",
    image: 'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=900&q=80',
    viewers: 1284,
  },
  {
    id: 2,
    name: 'dilshod_chef',
    avatar: '/mock/avatar-sardor.jpg',
    title: 'Osh tayyorlash',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    viewers: 856,
  },
];

/** Lenta tepasidagi story halqalari - "magnitli" kattalashish bilan. */
export function StoriesBar({ groups, onOpen, onAdd }: StoriesBarProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const { t } = useLang();
  const { friends: closeFriends } = useCloseFriends();
  const [live, setLive] = useState<LiveItem | null>(null);
  const [audio, setAudio] = useState<AudioRoom | null>(null);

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
      {LIVES.map((l) => (
        <button type="button" className="story-item live-item" key={l.id} onClick={() => setLive(l)}>
          <span className="story-ring live-ring">
            <Avatar user={{ username: l.name, avatar: l.avatar }} size="md" />
            <span className="live-badge">
              <i /> {t('stories.live')}
            </span>
          </span>
          <span className="story-name">{l.name}</span>
        </button>
      ))}
      {AUDIO_ROOMS.map((room) => (
        <button type="button" className="story-item audio-item" key={`audio-${room.id}`} onClick={() => setAudio(room)}>
          <span className="story-ring audio-ring">
            <Mic />
          </span>
          <span className="story-name">{t('stories.audio')}</span>
        </button>
      ))}
      {groups.map((g, i) => {
        const unseen = g.stories.some((s) => !s.seen);
        const owner = g.user ?? { id: i, username: 'foydalanuvchi', avatar: '' };
        return (
          <button type="button" className="story-item" key={owner.id} onClick={() => onOpen(i)}>
            <span className={`story-ring ${unseen ? 'unseen' : 'seen'}${closeFriends.includes(owner.username) ? ' close' : ''}`}>
              <Avatar user={owner} size="md" />
            </span>
            <span className="story-name">{owner.username}</span>
          </button>
        );
      })}
      {live && <LiveViewer live={live} onClose={() => setLive(null)} />}
      {audio && <AudioRoomModal room={audio} onClose={() => setAudio(null)} />}
    </div>
  );
}
