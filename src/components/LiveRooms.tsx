import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Clock, Crown, Flame, Heart, Radio, Send, Sparkles, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Modal } from './Modal';
import { Avatar } from './Avatar';
import { supabase } from '../lib/supabase';
import {
  formatRoomRemaining,
  roomRemainingMs,
  sendRoomMessage,
  subscribeLiveRooms,
  subscribeRoomMessages,
  type LiveRoom,
  type LiveRoomMessage,
} from '../lib/liveRooms';
import '../styles/live-rooms.css';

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

/** Xabar vaqti — HH:MM. */
function hhmm(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/* ---------------- asosiy panel ---------------- */

/**
 * Bosh sahifadagi "Jonli Xonalar" paneli — FAQAT KUZATISH UCHUN.
 * Xonalar Supabase `live_rooms` jadvalidan real-time keladi;
 * yangi xona Sozlamalar → "Jonli Xona Yaratish" bo'limidan ochiladi.
 */
export function LiveRooms() {
  const { user } = useAuth();
  const me = user?.username || 'mehmon';
  const [rooms, setRooms] = useState<LiveRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<LiveRoom | null>(null);
  const [now, setNow] = useState(Date.now());

  // Real-time ro'yxat (Postgres Changes + zaxira polling).
  useEffect(() => {
    const unsub = subscribeLiveRooms((list) => {
      setRooms(list);
      setLoading(false);
    });
    return unsub;
  }, []);

  // Qolgan vaqtni yangilab turadi va 12 soat tugaganda ro'yxatdan olib tashlaydi.
  useEffect(() => {
    const t = window.setInterval(() => {
      const nextNow = Date.now();
      setNow(nextNow);
      setRooms((prev) => prev.filter((r) => roomRemainingMs(r, nextNow) > 0));
    }, 30000);
    return () => window.clearInterval(t);
  }, []);

  const totalViewers = useMemo(
    () => rooms.reduce((sum, r) => sum + (r.listeners_count || 0), 0),
    [rooms]
  );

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
        </header>

        <div className="lr-list">
          {loading ? (
            <p className="lr-empty">Xonalar yuklanmoqda…</p>
          ) : rooms.length === 0 ? (
            <p className="lr-empty">
              Hozircha jonli xona yo&apos;q — Sozlamalar bo&apos;limidan yangi xona oching! 🎙️
            </p>
          ) : (
            rooms.map((room) => {
              const left = roomRemainingMs(room, now);
              return (
                <button key={room.id} type="button" className="lr-room" onClick={() => setActive(room)}>
                  <span className="lr-room-wave" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="lr-room-main">
                    <b>{room.title}</b>
                    <span className="muted">
                      @{room.host_username} · {room.listeners_count || 1} ishtirokchi
                    </span>
                  </span>
                  <span className="lr-room-meta">
                    <span className="lr-viewers">
                      <Users /> {room.listeners_count || 1}
                    </span>
                    <span className="lr-ttl">
                      <Clock /> {formatRoomRemaining(left)}
                    </span>
                    <span className="lr-room-cta">
                      Qo&apos;shilish <ChevronRight />
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {active &&
        createPortal(
          <LiveRoomModal room={active} me={me} onClose={() => setActive(null)} now={now} />,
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
  now: number;
}

/** Jonli xona: ishtirokchilar (presence), real-time chat va reaksiyalar. */
function LiveRoomModal({ room, me, onClose, now }: LiveRoomModalProps) {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<LiveRoomMessage[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [fx, setFx] = useState<FxItem[]>([]);
  const fxIdRef = useRef(0);
  const chatRef = useRef<HTMLDivElement>(null);

  // Xona xabarlari — Supabase room_messages (real-time).
  useEffect(() => subscribeRoomMessages(room.id, setMessages), [room.id]);

  // Ishtirokchilar — Supabase Realtime presence (haqiqiy onlayn foydalanuvchilar).
  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    const channel = sb.channel(`room-${room.id}`);
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ username: string }>();
        const names = Object.values(state)
          .map((arr) => arr[0]?.username)
          .filter((n): n is string => !!n);
        setPeople(Array.from(new Set(names)));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.track({ username: me });
          } catch {
            /* presence ijobiy bo'lmasa ham xona ochiq qoladi */
          }
        }
      });
    return () => {
      try {
        channel.untrack();
      } catch {
        /* jim */
      }
      sb.removeChannel(channel);
    };
  }, [room.id, me]);

  // Chat doim oxirgi xabarga siljiydi.
  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  // Reaksiya animatsiyasi: har bir element 1.7 sonradan yo'qoladi.
  useEffect(() => {
    if (!fx.length) return;
    const timer = window.setTimeout(() => setFx((cur) => cur.slice(1)), 1700);
    return () => window.clearTimeout(timer);
  }, [fx]);

  const react = (kind: ReactionKind) =>
    setFx((cur) => [...cur, { id: fxIdRef.current++, kind, x: 8 + Math.random() * 78 }].slice(-14));

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    await sendRoomMessage(room.id, me, value);
  };

  // Ega doim ro'yxatning boshida (taq) bilan ko'rinadi.
  const participants = Array.from(new Set([room.host_username, ...people]));

  return (
    <Modal onClose={onClose} className="live-room-modal">
      <header className="lr-modal-head">
        <span className="lr-modal-live">
          <i /> JONLI
        </span>
        <div className="lr-modal-title">
          <b>{room.title}</b>
          <span className="muted">
            @{room.host_username} · {participants.length} ishtirokchi · {formatRoomRemaining(roomRemainingMs(room, now))}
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
            {participants.map((name) => (
              <li key={name}>
                <Avatar user={{ username: name, avatar: '' }} size="sm" />
                <span className="lr-person-name">@{name}</span>
                {name === room.host_username && (
                  <span className="lr-host" title="Xona egasi">
                    <Crown />
                  </span>
                )}
                {people.includes(name) && <i className="lr-on" aria-label="Onlayn" />}
              </li>
            ))}
          </ul>
        </aside>

        <section className="lr-main">
          <div className="lr-chat" ref={chatRef}>
            {messages.length === 0 && <p className="lr-empty">Hali xabar yo&apos;q — birinchi bo&apos;lib yozing! 💬</p>}
            {messages.map((m) => (
              <div key={m.id} className={`lr-msg${m.username === me ? ' mine' : ''}`}>
                <Avatar user={{ username: m.username, avatar: '' }} size="sm" />
                <div className="lr-msg-body">
                  <b>
                    @{m.username}
                    {m.username === room.host_username && <Crown className="lr-msg-crown" size={11} />}
                    <time dateTime={m.created_at}>{hhmm(m.created_at)}</time>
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
              <Send />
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
