import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { api } from '../api/client';
import { sendCloudMessage, subscribeCloudMessages } from '../lib/cloud';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../lib/useLanguage';
import type { Conversation, Message } from '../types';
import { Avatar } from './Avatar';
import { StickerView } from './Stickers';
import '../styles/quick-messages.css';

/** O'ng pastdagi "Messages" kapsulasi va tezkor mini-chat. */
export function QuickMessages() {
  const { user } = useAuth();
  const { unread, lastEvent } = useRealtime();
  const { showToast } = useToast();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    api<{ conversations: Conversation[] }>('/conversations')
      .then((d) => {
        setConversations(Array.isArray(d?.conversations) ? d.conversations : []);
        setSelected((prev) => prev ?? d.conversations[0]?.id ?? null);
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!selected) return;
    api<{ messages: Message[] }>(`/conversations/${selected}/messages`)
      .then((d) => setMessages(Array.isArray(d?.messages) ? d.messages.slice(-40) : []))
      .catch(() => {});
  }, [selected]);

  useEffect(() => {
    if (lastEvent?.type === 'message' && lastEvent.data.conversationId === selected) {
      const msg = lastEvent.data.message;
      setMessages((ms) => (ms.some((m) => m.id === msg.id) ? ms : [...ms, msg]));
      setTyping(false);
    }
  }, [lastEvent, selected]);

  // Bulutdan kelgan xabarlar.
  useEffect(() => {
    if (!user || !selected) return;
    const partner = conversations.find((c) => c.id === selected)?.user;
    if (!partner) return;
    return subscribeCloudMessages(user.username, (m) => {
      if (m.sender_username !== partner.username) return;
      setMessages((ms) => [
        ...ms,
        {
          id: -m.id,
          sender_id: partner.id,
          text: m.text,
          image: '',
          shared_post_id: null,
          deleted: false,
          read_at: null,
          created_at: m.created_at,
          reactions: [],
        },
      ]);
    });
  }, [user, selected, conversations]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || !selected) return;
    setText('');
    try {
      const d = await api<{ message: Message }>(`/conversations/${selected}/messages`, {
        method: 'POST',
        body: { text: value },
      });
      setMessages((ms) => [...ms, d.message]);
      const partner = conversations.find((c) => c.id === selected)?.user;
      if (user && partner) {
        sendCloudMessage({ sender_username: user.username, receiver_username: partner.username, text: value }).catch(() => {});
      }
      setTyping(true);
      window.setTimeout(() => setTyping(false), 1700);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const friends = conversations.slice(0, 3);
  const current = conversations.find((c) => c.id === selected);

  return (
    <>
      {!open && (
        <button type="button" className="msg-pill" onClick={() => setOpen(true)} aria-label={t('nav.messages')}>
          <Send />
          <span className="msg-pill-label">{t('nav.messages')}</span>
          <span className="msg-pill-avatars">
            {friends.map((c) => (
              <span className="msg-pill-avatar" key={c.id}>
                <Avatar user={c.user ?? { username: '?', avatar: '' }} size="sm" />
                {c.online && <i className="msg-pill-online" />}
              </span>
            ))}
          </span>
          {unread > 0 && <span className="msg-pill-badge">{unread > 9 ? '9+' : unread}</span>}
        </button>
      )}

      {open && (
        <div className="quick-chat">
          <header className="qc-head">
            <span className="qc-title">
              <Send /> {t('nav.messages')}
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Yopish">
              <X />
            </button>
          </header>

          <div className="qc-friends">
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`qc-friend${selected === c.id ? ' active' : ''}`}
                onClick={() => setSelected(c.id)}
                title={c.user?.username || 'foydalanuvchi'}
              >
                <Avatar user={c.user} size="sm" online={c.online} />
              </button>
            ))}
          </div>

          <div className="qc-messages" ref={listRef}>
            {current && <p className="qc-with">@{current.user?.username || 'foydalanuvchi'} bilan suhbat</p>}
            {messages.map((m) => (
              <div key={m.id} className={`qc-msg${m.sender_id === user?.id ? ' mine' : ''}`}>
                {m.sticker ? (
                  <StickerView sticker={m.sticker} size="sm" />
                ) : m.image ? (
                  <img src={m.image} alt="" />
                ) : (
                  m.text || 'Media'
                )}
              </div>
            ))}
            {typing && (
              <div className="qc-typing">
                <span className="typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
          </div>

          <form className="qc-form" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('chat.placeholder')}
              maxLength={2000}
              aria-label="Xabar"
            />
            <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
              <Send />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
