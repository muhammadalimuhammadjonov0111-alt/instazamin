import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Mic, Paperclip, Phone, Smile, Sticker, Video } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { useMarket } from '../lib/useMarket';
import { useLang } from '../lib/useLanguage';
import { sendCloudMessage, subscribeCloudMessages } from '../lib/cloud';
import { compressImage } from '../lib/media';
import type { Conversation, Message, Post } from '../types';
import { Avatar } from './Avatar';
import { ChatMessage } from './ChatMessage';
import { EmojiPicker } from './EmojiPicker';
import { StickerPicker } from './Stickers';
import { PostModal } from './PostModal';
import '../styles/chat.css';

interface ChatWindowProps {
  conversationId: number;
  onBack?: () => void;
}

/** Bitta suhbat oynasi: xabarlar, yuborish, reaksiyalar (real-time). */
export function ChatWindow({ conversationId, onBack }: ChatWindowProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [vanish, setVanish] = useState(false);
  const [vanishing, setVanishing] = useState<Set<number>>(new Set());
  const vanishRef = useRef(false);
  const vanishTimers = useRef<Map<number, number[]>>(new Map());
  const [sharedPost, setSharedPost] = useState<Post | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const replyTimer = useRef<number | null>(null);
  const { user } = useAuth();
  const { lastEvent, refreshUnread } = useRealtime();
  const { showToast } = useToast();
  const { theme: chatTheme } = useMarket();
  const { t } = useLang();

  const load = useCallback(async () => {
    const data = await api<{ conversation: Conversation; messages: Message[] }>(
      `/conversations/${conversationId}/messages`
    );
    setConversation(data.conversation);
    setMessages(Array.isArray(data?.messages) ? data.messages : []);
    await api(`/conversations/${conversationId}/read`, { method: 'POST' }).catch(() => {});
    refreshUnread();
  }, [conversationId, refreshUnread]);

  useEffect(() => {
    load().catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [load, showToast]);

  useEffect(() => {
    return () => {
      if (replyTimer.current) window.clearTimeout(replyTimer.current);
      vanishTimers.current.forEach(([a, b]) => {
        window.clearTimeout(a);
        window.clearTimeout(b);
      });
    };
  }, []);

  /** Yashirin rejimda xabar 8 soniyadan keyin tutundek yo'qoladi. */
  const scheduleVanish = useCallback((id: number) => {
    if (!vanishRef.current || id < 0) return;
    const t1 = window.setTimeout(() => setVanishing((set) => new Set(set).add(id)), 7300);
    const t2 = window.setTimeout(() => {
      setMessages((ms) => ms.filter((m) => m.id !== id));
      setVanishing((set) => {
        const next = new Set(set);
        next.delete(id);
        return next;
      });
      vanishTimers.current.delete(id);
    }, 8000);
    vanishTimers.current.set(id, [t1, t2]);
  }, []);

  const toggleVanish = () => {
    const next = !vanishRef.current;
    vanishRef.current = next;
    setVanish(next);
    if (!next) {
      vanishTimers.current.forEach(([a, b]) => {
        window.clearTimeout(a);
        window.clearTimeout(b);
      });
      vanishTimers.current.clear();
      setVanishing(new Set());
    }
  };

  // Boshqa shahardagi foydalanuvchidan kelgan xabarlar (Supabase realtime).
  useEffect(() => {
    if (!user || !conversation) return;
    const partner = conversation.user;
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
  }, [user, conversation]);

  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.type === 'message' && lastEvent.data.conversationId === conversationId) {
      const msg = lastEvent.data.message;
      setMessages((ms) => (ms.some((m) => m.id === msg.id) ? ms : [...ms, msg]));
      setTyping(false);
      scheduleVanish(msg.id);
      api(`/conversations/${conversationId}/read`, { method: 'POST' }).catch(() => {});
      refreshUnread();
    }
    if (lastEvent.type === 'reaction') {
      const { messageId, reactions } = lastEvent.data;
      setMessages((ms) => ms.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    }
    if (lastEvent.type === 'message-update') {
      const { messageId } = lastEvent.data;
      setMessages((ms) =>
        ms.map((m) =>
          m.id === messageId
            ? { ...m, deleted: true, text: '', image: '', sharedPost: null, reactions: [] }
            : m
        )
      );
    }
  }, [lastEvent, conversationId, refreshUnread, scheduleVanish]);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight });
  }, [messages, typing]);

  /** 1.5 soniya "yozmoqda..." ko'rsatadi - javobni demo profil serverdan yuboradi. */
  const showTyping = () => {
    if (replyTimer.current) window.clearTimeout(replyTimer.current);
    setTyping(true);
    replyTimer.current = window.setTimeout(() => {
      setTyping(false);
      replyTimer.current = null;
    }, 1600);
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    setEmojiOpen(false);
    try {
      const data = await api<{ message: Message }>(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { text: value },
      });
      setMessages((ms) => [...ms, data.message]);
      scheduleVanish(data.message.id);
      showTyping();
      if (user && conversation) {
        sendCloudMessage({
          sender_username: user.username,
          receiver_username: conversation.user.username,
          text: value,
        }).catch(() => {});
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const sendImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      const image = await compressImage(file, 1080, 0.85);
      const data = await api<{ message: Message }>(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { image },
      });
      setMessages((ms) => [...ms, data.message]);
      scheduleVanish(data.message.id);
      showTyping();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const sendSticker = async (key: string) => {
    setStickerOpen(false);
    try {
      const data = await api<{ message: Message }>(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { sticker: key },
      });
      setMessages((ms) => [...ms, data.message]);
      scheduleVanish(data.message.id);
      showTyping();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const react = async (messageId: number, emoji: string) => {
    // Demo avto-javob xabarlari serverda yo'q - faqat mahalliy yangilaymiz.
    if (messageId < 0) {
      setMessages((ms) =>
        ms.map((m) =>
          m.id === messageId
            ? { ...m, reactions: [{ emoji, count: 1, mine: true }] }
            : m
        )
      );
      return;
    }
    try {
      await api(`/messages/${messageId}/react`, { method: 'POST', body: { emoji } });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const unsend = async (messageId: number) => {
    if (messageId < 0) {
      setMessages((ms) => ms.filter((m) => m.id !== messageId));
      return;
    }
    if (!window.confirm("Xabarni o'chirishni xohlaysizmi?")) return;
    try {
      await api(`/messages/${messageId}`, { method: 'DELETE' });
      setMessages((ms) =>
        ms.map((m) =>
          m.id === messageId ? { ...m, deleted: true, text: '', image: '', sharedPost: null, reactions: [] } : m
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const openPost = async (postId: number) => {
    try {
      const data = await api<{ post: Post }>(`/posts/${postId}`);
      setSharedPost(data.post);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  return (
    <>
      <div className={`chat${vanish ? ' vanish' : ''}${chatTheme ? ` chat-theme-${chatTheme}` : ''}`}>
        <header className="chat-head">
          {onBack && (
            <button type="button" className="back-btn" onClick={onBack} aria-label="Orqaga">
              <ArrowLeft />
            </button>
          )}
          {conversation && (
            <>
              <Avatar user={conversation.user} size="sm" online={conversation.online} />
              <div className="chat-user">
                <b>{conversation.user.username}</b>
                {typing ? (
                  <span className="chat-status typing-indicator">
                    yozmoqda
                    <span className="typing-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                  </span>
                ) : (
                  <span className={`chat-status${conversation.online ? ' online' : ' muted'}`}>
                    {conversation.online ? t('status.online') : t('status.offline')}
                  </span>
                )}
              </div>
              <div className="chat-head-actions">
                <button
                  type="button"
                  className={`icon-btn${vanish ? ' vanish-on' : ''}`}
                  title={vanish ? "Yashirin rejimni o'chirish" : 'Yashirin rejim'}
                  onClick={toggleVanish}
                >
                  {vanish ? <EyeOff /> : <Eye />}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Qo'ng'iroq"
                  onClick={() => showToast("Ovozli qo'ng'iroqlar tez kunda")}
                >
                  <Phone />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Video qo'ng'iroq"
                  onClick={() => showToast("Video qo'ng'iroqlar tez kunda")}
                >
                  <Video />
                </button>
              </div>
            </>
          )}
        </header>

        {vanish && (
          <div className="vanish-banner">
            <EyeOff /> Yashirin rejim yoqilgan - xabarlar 8 soniyada yo'qoladi
          </div>
        )}

        <div className="chat-messages" ref={boxRef}>
          {messages.map((m) => (
            <ChatMessage
              key={m.id}
              message={m}
              isMine={m.sender_id === user?.id}
              vanishing={vanishing.has(m.id)}
              onReact={react}
              onUnsend={unsend}
              onOpenPost={openPost}
            />
          ))}
          {typing && (
            <div className="msg-wrap left typing-bubble-wrap">
              <div className="msg theirs typing-bubble">
                <span className="typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}
          {messages.length === 0 && !typing && <p className="empty">Suhbatni boshlang</p>}
        </div>

        {stickerOpen && (
          <div className="chat-emoji-bar">
            <StickerPicker onPick={sendSticker} />
          </div>
        )}

        {emojiOpen && (
          <div className="chat-emoji-bar">
            <EmojiPicker
              onPick={(emoji) => {
                setText((t) => t + emoji);
                setEmojiOpen(false);
              }}
            />
          </div>
        )}

        <form className="chat-form" onSubmit={send}>
          <button
            type="button"
            className="icon-btn"
            title="Stiker"
            onClick={() => {
              setStickerOpen((v) => !v);
              setEmojiOpen(false);
            }}
          >
            <Sticker />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Emoji"
            onClick={() => {
              setEmojiOpen((v) => !v);
              setStickerOpen(false);
            }}
          >
            <Smile />
          </button>
          <button type="button" className="icon-btn attach-btn" title="Rasm" onClick={() => fileRef.current?.click()}>
            <Paperclip />
          </button>
          <input type="file" accept="image/*" hidden ref={fileRef} onChange={(e) => sendImage(e.target.files?.[0])} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('chat.placeholder')}
            autoComplete="off"
            maxLength={2000}
          />
          <button
            type="button"
            className="icon-btn mic-btn"
            title="Ovozli xabar"
            onClick={() => showToast("Ovozli xabarlar tez kunda")}
          >
            <Mic />
          </button>
          <button className="btn-primary" type="submit">
            Yuborish
          </button>
        </form>
      </div>
      {sharedPost && <PostModal post={sharedPost} onClose={() => setSharedPost(null)} />}
    </>
  );
}
