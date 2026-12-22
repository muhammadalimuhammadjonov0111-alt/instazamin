import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Cloud, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchCloudMessages,
  sendCloudMessage,
  subscribeCloudMessages,
  type CloudMessage,
  type CloudProfile,
} from '../lib/cloud';
import { Avatar } from './Avatar';
import '../styles/cloud-chat.css';

interface CloudChatProps {
  partner: CloudProfile;
  onBack?: () => void;
}

/** Supabase orqali real vaqtda ishlaydigan chat (boshqa shahardagi foydalanuvchi bilan). */
export function CloudChat({ partner, onBack }: CloudChatProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<CloudMessage[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const me = user?.username || '';

  useEffect(() => {
    if (!me) return;
    setMessages([]);
    fetchCloudMessages(me, partner.username)
      .then(setMessages)
      .catch(() => {});
    return subscribeCloudMessages(me, (m) => {
      if (m.sender_username !== partner.username) return;
      setMessages((ms) => (ms.some((x) => x.id === m.id) ? ms : [...ms, m]));
    });
  }, [me, partner.username]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || !me) return;
    setText('');
    const optimistic: CloudMessage = {
      id: -Date.now(),
      sender_username: me,
      receiver_username: partner.username,
      text: value,
      created_at: new Date().toISOString(),
    };
    setMessages((ms) => [...ms, optimistic]);
    await sendCloudMessage({
      sender_username: me,
      receiver_username: partner.username,
      text: value,
    }).catch(() => {});
  };

  return (
    <div className="cloud-chat">
      <header className="cc-head">
        {onBack && (
          <button type="button" className="cc-back" onClick={onBack} aria-label="Orqaga">
            <ArrowLeft />
          </button>
        )}
        <Avatar user={{ username: partner.username, avatar: partner.avatar_url || '' }} size="sm" />
        <div className="cc-user">
          <b>{partner.full_name || partner.username}</b>
          <span>@{partner.username}</span>
        </div>
        <span className="cc-cloud">
          <Cloud /> Bulut
        </span>
      </header>

      <div className="cc-messages" ref={listRef}>
        {messages.map((m) => (
          <div key={m.id} className={`cc-msg${m.sender_username === me ? ' mine' : ''}`}>
            {m.text}
          </div>
        ))}
        {messages.length === 0 && (
          <p className="cc-empty">
            Suhbatni boshlang - xabar bir shahardan boshqasiga real vaqtda boradi.
          </p>
        )}
      </div>

      <form className="cc-form" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Xabar yozing..."
          maxLength={2000}
          aria-label="Xabar"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
          <Send />
        </button>
      </form>
    </div>
  );
}
