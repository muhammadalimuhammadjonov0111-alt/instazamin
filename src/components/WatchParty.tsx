import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Flame, Heart, Laugh, Send, Star, Users, type LucideIcon } from 'lucide-react';
import { Avatar } from './Avatar';
import '../styles/watch-party.css';

interface ChatMsg {
  id: number;
  user: { username: string; avatar: string };
  text: string;
  mine?: boolean;
}

/* Soxta demo chat yo'q — faqat haqiqiy foydalanuvchi xabarlari. */
const SEED: ChatMsg[] = [];

interface FloatReaction {
  id: number;
  Icon: LucideIcon;
  color: string;
  left: number;
}

/** Reels yonidagi jonli chat paneli (Watch Party). */
export function WatchParty() {
  const [messages, setMessages] = useState<ChatMsg[]>(SEED);
  const [text, setText] = useState('');
  const [reactions, setReactions] = useState<FloatReaction[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(100);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    setMessages((m) => [
      ...m,
      { id: nextId.current++, user: { username: 'siz', avatar: '/mock/avatar-demo.jpg' }, text: value, mine: true },
    ]);
  };

  const react = (Icon: LucideIcon, color: string) => {
    const id = Date.now() + Math.random();
    setReactions((r) => [...r, { id, Icon, color, left: 10 + Math.random() * 70 }]);
    window.setTimeout(() => setReactions((r) => r.filter((x) => x.id !== id)), 2000);
  };

  return (
    <aside className="watch-party">
      <div className="wp-head">
        <span className="wp-title">
          <Users /> Watch Party
        </span>
        <span className="wp-live">
          <i /> JONLI
        </span>
      </div>

      <div className="wp-messages" ref={listRef}>
        {messages.length === 0 && (
          <p className="wp-empty muted">Hali xabar yo&apos;q — birinchi bo&apos;lib yozing! 💬</p>
        )}
        {messages.map((m) => (
          <div className={`wp-msg${m.mine ? ' mine' : ''}`} key={m.id}>
            <Avatar user={m.user} size="sm" />
            <div>
              <b>{m.user.username}</b>
              <span>{m.text}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="wp-reactions" aria-hidden="true">
        {reactions.map(({ id, Icon, color, left }) => (
          <Icon key={id} className="wp-reaction" style={{ left: `${left}%`, color } as CSSProperties} />
        ))}
      </div>

      <div className="wp-reaction-bar">
        <button type="button" onClick={() => react(Heart, '#ff4d6d')} aria-label="Yurak">
          <Heart />
        </button>
        <button type="button" onClick={() => react(Flame, '#fb923c')} aria-label="Olov">
          <Flame />
        </button>
        <button type="button" onClick={() => react(Laugh, '#facc15')} aria-label="Kulgi">
          <Laugh />
        </button>
        <button type="button" onClick={() => react(Star, '#38bdf8')} aria-label="Yulduz">
          <Star />
        </button>
      </div>

      <form className="wp-form" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Jonli izoh yozing..."
          maxLength={300}
          aria-label="Jonli izoh"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
          <Send />
        </button>
      </form>
    </aside>
  );
}
