import { useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  Hand,
  Headphones,
  Heart,
  LogOut,
  Mic,
  MicOff,
  Radio,
  Star,
  ThumbsUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { User } from '../types';
import { Avatar } from './Avatar';
import '../styles/audio-room.css';

export interface AudioRoom {
  id: number;
  title: string;
  listeners: number;
  speakers: User[];
}

const REACTIONS: { key: string; Icon: LucideIcon; color: string }[] = [
  { key: 'fire', Icon: Flame, color: '#fb923c' },
  { key: 'clap', Icon: ThumbsUp, color: '#38bdf8' },
  { key: 'heart', Icon: Heart, color: '#ff4d6d' },
];

interface FloatReaction {
  id: number;
  Icon: LucideIcon;
  color: string;
  left: number;
}

/** Jonli audio xona: spikerlar, to'lqinlar va boshqaruv tugmalari. */
export function AudioRoomModal({ room, onClose }: { room: AudioRoom; onClose: () => void }) {
  const [hand, setHand] = useState(false);
  const [mic, setMic] = useState(true);
  const [floats, setFloats] = useState<FloatReaction[]>([]);

  const react = (Icon: LucideIcon, color: string) => {
    const id = Date.now() + Math.random();
    setFloats((f) => [...f.slice(-20), { id, Icon, color, left: 12 + Math.random() * 76 }]);
    window.setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1900);
  };

  return createPortal(
    <div
      className="audio-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="audio-shell">
        <div className="audio-head">
          <span className="audio-live">
            <Radio /> JONLI AUDIO
          </span>
          <span className="audio-listeners">
            <Headphones /> {room.listeners}
          </span>
          <button type="button" className="audio-close" onClick={onClose} aria-label="Yopish">
            <X />
          </button>
        </div>

        <h3 className="audio-title">{room.title}</h3>

        <div className="audio-stage">
          {room.speakers.map((sp, i) => (
            <div className={`audio-speaker${i === 0 ? ' host' : ''}`} key={sp.id}>
              <span className="audio-avatar" style={{ animationDelay: `${i * 0.35}s` }}>
                <span className="audio-rings">
                  <i />
                  <i />
                  <i />
                </span>
                <Avatar user={sp} size="lg" />
              </span>
              <b>{sp.name || sp.username}</b>
              {i === 0 ? (
                <span className="audio-host">
                  <Star /> Host
                </span>
              ) : (
                <span className="audio-muted">
                  <MicOff /> Jim
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="audio-wave" aria-hidden="true">
          {Array.from({ length: 30 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${i * 0.06}s` }} />
          ))}
        </div>

        <div className="audio-reactions">
          {REACTIONS.map(({ key, Icon, color }) => (
            <button
              key={key}
              type="button"
              className="audio-react-btn"
              style={{ color }}
              onClick={() => react(Icon, color)}
              aria-label={`Reaksiya: ${key}`}
            >
              <Icon />
            </button>
          ))}
          <span className="audio-reactions-label">Reaksiya yuborish</span>
        </div>

        <div className="audio-actions">
          <button type="button" className={`audio-btn${hand ? ' on' : ''}`} onClick={() => setHand((v) => !v)}>
            <Hand /> {hand ? "Qo'l ko'tarilgan" : "Qo'l ko'tarish"}
          </button>
          <button type="button" className={`audio-btn${mic ? ' on' : ''}`} onClick={() => setMic((v) => !v)}>
            {mic ? <Mic /> : <MicOff />} {mic ? 'Mikrofon' : "Mik o'chiq"}
          </button>
          <button type="button" className="audio-btn leave" onClick={onClose}>
            <LogOut /> Xonadan chiqish
          </button>
        </div>

        <div className="audio-floats" aria-hidden="true">
          {floats.map(({ id, Icon, color, left }) => (
            <Icon key={id} className="audio-float" style={{ left: `${left}%`, color } as CSSProperties} />
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
