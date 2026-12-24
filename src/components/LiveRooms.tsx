import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Crown, Flame, Heart, MessageCircle, Plus, Radio, Sparkles, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Modal } from './Modal';
import { Avatar } from './Avatar';
import '../styles/live-rooms.css';

/* ---------------- ma'lumot modellari ---------------- */

interface RoomUser {
  id: string;
  username: string;
  host?: boolean;
}

interface RoomMessage {
  id: string;
  username: string;
  text: string;
  at: number;
}

export interface LiveRoom {
  id: string;
  topic: string;
  host: string;
  created_at: number;
  participants: RoomUser[];
  messages: RoomMessage[];
}

const STORAGE_KEY = 'instazamin_live_rooms_v1';
const MAX_MESSAGES = 60;

const VISITOR_NAMES = [
  'aziz', 'madina', 'sardor', 'nilufar', 'dilshod', 'kamola',
  'otabek', 'umida', 'jazmin', 'bekzod', 'sevara', 'jasur',
];

const CHAT_PHRASES = [
  'Assalomu alaykum hammaga! 👋',
  'Bu xona juda zo\'r ekan 😄',
  'Fikringiz bilan bo\'lishing',
  'Bugungi mavzu juda qiziq',
  'Rahmat, barakalla! 🙌',
  'Yana bir savol: nima deysiz?',
  'Salom! Men ham qo\'shildim 🙌',
  'Suhbat juda maroqli ketmoqda',
  'Post ham zo\'r chiqdi 📸',
  'Taklif uchun rahmat! ✨',
];

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Dastlabki jonli xonalar (panel darhol tirik ko'rinsin). */
function seedRooms(): LiveRoom[] {
  const now = Date.now();
  return [
    {
      id: 'seed-it',
      topic: 'IT va Dasturlash',
      host: 'zamin',
      created_at: now - 12 * 60 * 1000,
      participants: [
        { id: 'p1', username: 'zamin', host: true },
        { id: 'p2', username: 'aziz' },
        { id: 'p3', username: 'madina' },
        { id: 'p4', username: 'jasur' },
      ],
      messages: [
        { id: 'm1', username: 'zamin', text: 'Xonaga xush kelibsiz! Bugun React haqida suhbatlashamiz 🚀', at: now - 11 * 60 * 1000 },
        { id: 'm2', username: 'aziz', text: 'Salom! Qaysi mavzudan boshlaymiz?', at: now - 9 * 60 * 1000 },
        { id: 'm3', username: 'madina', text: 'Men ham qo\'shildim, mavzu juda qiziq 😄', at: now - 6 * 60 * 1000 },
      ],
    },
    {
      id: 'seed-talk',
      topic: 'Kechki suhbat xonasi',
      host: 'madina',
      created_at: now - 40 * 60 * 1000,
      participants: [
        { id: 'p5', username: 'madina', host: true },
        { id: 'p6', username: 'kamola' },
        { id: 'p7', username: 'otabek' },
      ],
      messages: [
        { id: 'm4', username: 'madina', text: 'Kechki kayfiyat bilan bo\'lishing! ☕', at: now - 38 * 60 * 1000 },
        { id: 'm5', username: 'otabek', text: 'Bugun juda yaxshi kun o\'tdi 🌤️', at: now - 30 * 60 * 1000 },
      ],
    },
  ];
}

function loadRooms(): LiveRoom[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LiveRoom[];
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {
    /* kesh buzilgan — seed bilan davom etamiz */
  }
  return seedRooms();
}

/* ---------------- floating reaksiyalar ---------------- */

type ReactionKind = 'heart' | 'flame' | 'sparkles';

const REACTIONS: { kind: ReactionKind; Icon: typeof Heart; label: string }[] = [
  { kind: 'heart', Icon: Heart, label: 'Yurakcha' },
  { kind: 'flame', Icon: Flame, label: 'Olov' },
  { kind: 'sparkles', Icon: Sparkles, label: 'Ulgurlar' },
];

interface FxItem {
  id: number;
  kind: ReactionKind;
  x: number;
}

/* ---------------- asosiy panel ---------------- */

/** Bosh sahifa tepasidagi "Jonli Xonalar" paneli. */
export function LiveRooms() {
  const { user } = useAuth();
  const me = user?.username || 'mehmon';
  const [rooms, setRooms] = useState<LiveRoom[]>(loadRooms);
  const [topic, setTopic] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [totalViewers, setTotalViewers] = useState(0);

  // Xonalar soni o'zgarganda "jami tomoshabinlar" hisobini yangilaymiz.
  useEffect(() => {
    setTotalViewers(rooms.reduce((sum, r) => sum + r.participants.length, 0));
  }, [rooms]);

  // Xonalar localStorage'da saqlanadi.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms.slice(0, 30)));
    } catch {
      /* saqlab bo'lmasa — joriy sessiya davom etadi */
    }
  }, [rooms]);

  const activeRoom = useMemo(() => rooms.find((r) => r.id === activeId) ?? null, [rooms, activeId]);

  const updateRoom = (id: string, fn: (room: LiveRoom) => LiveRoom) =>
    setRooms((cur) => cur.map((r) => (r.id === id ? fn(r) : r)));

  const createRoom = (e: FormEvent) => {
    e.preventDefault();
    const name = topic.trim();
    if (name.length < 2) return;
    const room: LiveRoom = {
      id: uid(),
      topic: name.slice(0, 60),
      host: me,
      created_at: Date.now(),
      participants: [{ id: uid(), username: me, host: true }],
      messages: [
        { id: uid(), username: me, text: `Xona ochildi: «${name.slice(0, 60)}». Do'stlarni taklif qiling! 🎉`, at: Date.now() },
      ],
    };
    setRooms((cur) => [room, ...cur]);
    setTopic('');
    setActiveId(room.id);
  };

  const joinRoom = (id: string) => {
    setActiveId(id);
    updateRoom(id, (r) =>
      r.participants.some((p) => p.username === me)
        ? r
        : { ...r, participants: [...r.participants, { id: uid(), username: me }] }
    );
  };

  const closeRoom = () => setActiveId(null);

  return (
    <>
      <section className="live-rooms card">
        <header className="lr-head">
          <span className="lr-title">
            <span className="lr-radio">
              <Radio />
            </span>
            <b>Jonli Xonalar</b>
            <span className="lr-live-badge">
              <i /> JONLI
            </span>
            <span className="lr-total">
              <Users /> {totalViewers}
            </span>
          </span>

          <form className="lr-create" onSubmit={createRoom}>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Mavzu nomi (masalan: IT va Dasturlash)"
              aria-label="Yangi jonli xona mavzusi"
              maxLength={60}
            />
            <button type="submit" className="lr-create-btn" disabled={topic.trim().length < 2}>
              <Plus /> Xona ochish
            </button>
          </form>
        </header>

        <div className="lr-list">
          {rooms.length === 0 ? (
            <p className="lr-empty">Hali jonli xona yo&apos;q — birinchi bo&apos;lib xona oching! 🎙️</p>
          ) : (
            rooms.map((room) => (
              <button key={room.id} type="button" className="lr-room" onClick={() => joinRoom(room.id)}>
                <span className="lr-room-wave" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="lr-room-main">
                  <b>{room.topic}</b>
                  <span className="muted">
                    @{room.host} · {room.messages.length} xabar
                  </span>
                </span>
                <span className="lr-room-meta">
                  <span className="lr-viewers">
                    <Users /> {room.participants.length}
                  </span>
                  <span className="lr-room-cta">
                    Qo&apos;shilish <ChevronRight />
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {activeRoom &&
        createPortal(
          <LiveRoomModal
            room={activeRoom}
            me={me}
            onClose={closeRoom}
            onSend={(text) =>
              updateRoom(activeRoom.id, (r) => ({
                ...r,
                messages: [...r.messages, { id: uid(), username: me, text, at: Date.now() }].slice(-MAX_MESSAGES),
              }))
            }
            onUpdate={(fn) => updateRoom(activeRoom.id, fn)}
          />,
          document.body
        )}
    </>
  );
}

/* ---------------- xona oynasi ---------------- */

interface LiveRoomModalProps {
  room: LiveRoom;
  me: string;
  onClose: () => void;
  onSend: (text: string) => void;
  onUpdate: (fn: (room: LiveRoom) => LiveRoom) => void;
}

/** Jonli xona: ishtirokchilar, umumiy chat va uchib chiquvchi reaksiyalar. */
function LiveRoomModal({ room, me, onClose, onSend, onUpdate }: LiveRoomModalProps) {
  const [text, setText] = useState('');
  const [fx, setFx] = useState<FxItem[]>([]);
  const fxIdRef = useRef(0);
  const chatRef = useRef<HTMLDivElement>(null);

  // Interval callback doim oxirgi onUpdate funksiyasidan foydalanadi (referans yangilanmaydi).
  const updateRef = useRef(onUpdate);
  updateRef.current = onUpdate;

  // Chat doim oxirgi xabarga siljiydi.
  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [room.messages.length]);

  // Jonlilik: ishtirokchilar vaqti-vaqti bilan xabar yozadi / xonaga qo'shiladi.
  useEffect(() => {
    const chatTimer = window.setInterval(() => {
      updateRef.current((r) => {
        const others = r.participants.filter((p) => p.username !== me);
        if (!others.length) return r;
        const author = others[Math.floor(Math.random() * others.length)];
        const phrase = CHAT_PHRASES[Math.floor(Math.random() * CHAT_PHRASES.length)];
        return {
          ...r,
          messages: [...r.messages, { id: uid(), username: author.username, text: phrase, at: Date.now() }].slice(
            -MAX_MESSAGES
          ),
        };
      });
    }, 7000);

    const joinTimer = window.setInterval(() => {
      updateRef.current((r) => {
        if (r.participants.length >= 14) return r;
        const free = VISITOR_NAMES.filter((n) => !r.participants.some((p) => p.username === n));
        if (!free.length) return r;
        const name = free[Math.floor(Math.random() * free.length)];
        return { ...r, participants: [...r.participants, { id: uid(), username: name }] };
      });
    }, 13000);

    return () => {
      window.clearInterval(chatTimer);
      window.clearInterval(joinTimer);
    };
  }, [me]);

  // Reaksiya animatsiyasi: har bir element 1.7 sonradan yo'qoladi.
  useEffect(() => {
    if (!fx.length) return;
    const timer = window.setTimeout(() => setFx((cur) => cur.slice(1)), 1700);
    return () => window.clearTimeout(timer);
  }, [fx]);

  const react = (kind: ReactionKind) =>
    setFx((cur) => [...cur, { id: fxIdRef.current++, kind, x: 8 + Math.random() * 78 }].slice(-14));

  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend(value.slice(0, 400));
    setText('');
  };

  return (
    <Modal onClose={onClose} className="live-room-modal">
      <header className="lr-modal-head">
        <span className="lr-modal-live">
          <i /> JONLI
        </span>
        <div className="lr-modal-title">
          <b>{room.topic}</b>
          <span className="muted">
            @{room.host} · {room.participants.length} ishtirokchi
          </span>
        </div>
        <button type="button" className="lr-modal-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </header>

      <div className="lr-modal-body">
        <aside className="lr-side">
          <p className="lr-side-title">
            <Users /> Ishtirokchilar
          </p>
          <ul className="lr-people">
            {room.participants.map((p) => (
              <li key={p.id}>
                <Avatar user={{ username: p.username, avatar: '' }} size="sm" />
                <span className="lr-person-name">@{p.username}</span>
                {p.host && (
                  <span className="lr-host" title="Xona egasi">
                    <Crown />
                  </span>
                )}
                <i className="lr-on" aria-label="Onlayn" />
              </li>
            ))}
          </ul>
        </aside>

        <section className="lr-main">
          <div className="lr-chat" ref={chatRef}>
            {room.messages.map((m) => (
              <div key={m.id} className={`lr-msg${m.username === me ? ' mine' : ''}`}>
                <Avatar user={{ username: m.username, avatar: '' }} size="sm" />
                <div className="lr-msg-body">
                  <b>
                    @{m.username}
                    {m.username === room.host && <Crown className="lr-msg-crown" size={11} />}
                  </b>
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="lr-react-bar">
            {REACTIONS.map(({ kind, Icon, label }) => (
              <button key={kind} type="button" className={`lr-react lr-react-${kind}`} title={label} onClick={() => react(kind)}>
                <Icon />
              </button>
            ))}
            <span className="lr-react-hint">Reaksiya yuboring</span>
          </div>

          <form className="lr-input" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Jonli xonaga yozing..."
              aria-label="Xabar"
              maxLength={400}
            />
            <button type="submit" className="lr-send" disabled={!text.trim()} aria-label="Yuborish">
              <MessageCircle />
            </button>
          </form>

          {/* uchib chiquvchi reaksiyalar */}
          <div className="lr-fx" aria-hidden="true">
            {fx.map((item) => {
              const Icon = REACTIONS.find((r) => r.kind === item.kind)?.Icon ?? Heart;
              return (
                <span key={item.id} className={`lr-fx-item lr-fx-${item.kind}`} style={{ left: `${item.x}%` }}>
                  <Icon fill="currentColor" />
                </span>
              );
            })}
          </div>
        </section>
      </div>
    </Modal>
  );
}
