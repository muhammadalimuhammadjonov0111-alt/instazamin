import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Flame,
  Forward,
  Frown,
  Heart,
  Languages,
  Laugh,
  Mic,
  MoreVertical,
  Pause,
  Pin,
  Play,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  ThumbsUp,
  Trash2,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../lib/useLanguage';
import { usePresence } from '../lib/usePresence';
import { markConversationRead, markReadId } from '../lib/useReadState';
import { resetCloudUnread } from '../lib/useCloudUnread';
import {
  addProfileCoins,
  fetchCloudMessages,
  markCloudMessagesRead,
  fetchProfiles,
  sendCloudMessage,
  subscribeCloudMessages,
  parseCloudMessage,
  uploadMedia,
  type CloudMessage,
  type CloudProfile,
} from '../lib/cloud';
import { supabase } from '../lib/supabase';
import { sendGiftTo } from '../lib/giftFlow';
import { GIFS } from '../data/gifs';
import { maybeFireworks } from '../lib/fireworks';
import { Avatar } from './Avatar';
import { GiftButton, type GiftDef } from './GiftButton';
import { RoyalGiftScene } from './RoyalGiftScene';
import '../styles/cloud-chat.css';

interface CloudChatProps {
  partner: CloudProfile;
  onBack?: () => void;
}

/* ---------- xabar mazmuni ---------- */
type Payload =
  | { type: 'audio'; url: string; duration?: number }
  | { type: 'video_note'; url: string }
  | { type: 'gif'; url: string }
  | { type: 'gift'; gift_name: string; gift_coins: number }
  | { type: 'reaction'; target: number; emoji: string }
  | { type: 'pin'; target: number | null }
  | { type: 'reply'; text: string; replyTo: { id: number; username: string; text: string } };

function parsePayload(raw: string): Payload | null {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === 'object' && typeof data.type === 'string') return data as Payload;
  } catch {
    /* oddiy matn */
  }
  return null;
}

/** Xabar matnidan yoki maydonli maydonlarni (msg_type/audio_url/...) parse qiladi. */
function parseMessage(m: CloudMessage): Payload | null {
  const p = parsePayload(m.text);
  if (p) return p;
  return parseCloudMessage(m);
}

function plainText(m: CloudMessage): string {
  const p = parseMessage(m);
  if (!p) return m.text;
  if (p.type === 'audio') return 'Ovozli xabar';
  if (p.type === 'video_note') return 'Videoxabar';
  if (p.type === 'gif') return 'GIF';
  if (p.type === 'gift') return p.gift_name || 'Hadya';
  if (p.type === 'reply') return p.text;
  return '';
}

/** Xabar vaqti — HH:MM ko'rinishida. */
function msgTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** O'zimiz yuborgan xabar o'qilganmi (✓✓) — bazada is_read maydoni bor. */
function isReadMsg(m: CloudMessage): boolean {
  return (m as { is_read?: boolean | null }).is_read === true;
}

const REACTIONS: { emoji: string; Icon: LucideIcon }[] = [
  { emoji: '❤️', Icon: Heart },
  { emoji: '😂', Icon: Laugh },
  { emoji: '😮', Icon: Smile },
  { emoji: '😢', Icon: Frown },
  { emoji: '🔥', Icon: Flame },
  { emoji: '👍', Icon: ThumbsUp },
];
const reactionIcon = (emoji: string) => REACTIONS.find((r) => r.emoji === emoji)?.Icon ?? Heart;

/** Ovozli xabar pleyeri. */
function AudioBubble({ audio }: { audio: { url: string; duration?: number } }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.onended = () => setPlaying(false);
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };
  return (
    <span className="cc-audio">
      <audio ref={ref} src={audio.url} preload="metadata" />
      <button type="button" className="cc-audio-btn" onClick={toggle} aria-label={playing ? 'Pauza' : 'Ijro'}>
        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </button>
      <span className={`cc-wave${playing ? ' playing' : ''}`} aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${i * -0.08}s` }} />
        ))}
      </span>
      <span className="cc-audio-dur">{audio.duration ? `0:${String(audio.duration).padStart(2, '0')}` : 'ovoz'}</span>
    </span>
  );
}

/** Video Note: Telegram'usagidek dumaloq (220x220, border-radius: 50%). */
function VideoNoteBubble({ url }: { url: string }) {
  return (
    <span className="cc-video-note">
      <video src={url} controls playsInline />
    </span>
  );
}

/** 3D Royal Luxury hadya kartochkasi. */
function GiftBubble({ gift }: { gift: { gift_name: string; gift_coins: number } }) {
  return <RoyalGiftScene gift={gift.gift_name} coins={gift.gift_coins} />;
}

/** Supabase orqali real vaqtda ishlaydigan chat. */
export function CloudChat({ partner, onBack }: CloudChatProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { t } = useLang();
  const [messages, setMessages] = useState<CloudMessage[]>([]);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [pendingAudio, setPendingAudio] = useState<{ url: string; duration: number } | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: number; username: string; text: string } | null>(null);
  const [reactionFor, setReactionFor] = useState<number | null>(null);
  // Faol xabar (mobil bosishda chiqadigan ixcham gorizontal menyu).
  const [toolsFor, setToolsFor] = useState<number | null>(null);
  const [menuFor, setMenuFor] = useState<CloudMessage | null>(null);
  const [forwardFor, setForwardFor] = useState<CloudMessage | null>(null);
  const [people, setPeople] = useState<CloudProfile[]>([]);
  const [translations, setTranslations] = useState<Record<number, string>>({});
  const [gifOpen, setGifOpen] = useState(false);
  const [gifQuery, setGifQuery] = useState('');
  // Ovozli xabar / Videoxabar rejimi va video yozish natijasi
  const [sendMode, setSendMode] = useState<'audio' | 'video'>('audio');
  const [videoLive, setVideoLive] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const autoSendAudioRef = useRef(false);
  const videoLiveRef = useRef<HTMLVideoElement>(null);
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);
  const me = user?.username || '';
  const onlineUsers = usePresence(me);
  const partnerOnline = onlineUsers.includes(partner.username);
  const navigate = useNavigate();

  // Mobil ekranda chat ochilganda pastki menyuni yashirib turamiz.
  useEffect(() => {
    document.body.classList.add('chat-open');
    return () => document.body.classList.remove('chat-open');
  }, []);

  useEffect(() => {
    if (!me) return;
    setMessages([]);
    fetchCloudMessages(me, partner.username)
      .then(setMessages)
      .catch(() => {});
    return subscribeCloudMessages(me, (m) => {
      if (m.sender_username !== partner.username) return;
      maybeFireworks(m.text);
      setMessages((ms) => (ms.some((x) => x.id === m.id) ? ms : [...ms, m]));
    });
  }, [me, partner.username]);

  // video rejimida jonli oynav chuqurma elementi ekranga kelganida streamni birga olda qo'ng'irish.
  useEffect(() => {
    if (videoLive && videoLiveRef.current && streamRef.current) {
      videoLiveRef.current.srcObject = streamRef.current;
      videoLiveRef.current.play().catch(() => {});
    }
  }, [videoLive]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Chat ochilganda (va yangi xabar kelganda) o'qilgan deb belgilanadi.
  useEffect(() => {
    markConversationRead(partner.username);
    const maxId = messages.reduce((max, m) => Math.max(max, m.id), 0);
    markReadId(me, partner.username, maxId);
    if (maxId) markCloudMessagesRead(me, partner.username).catch(() => {});
    resetCloudUnread();
  }, [partner.username, messages.length, me]);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    },
    []
  );

  const appendLocal = (payload: string) => {
    setMessages((ms) => [
      ...ms,
      {
        id: -Date.now(),
        sender_username: me,
        receiver_username: partner.username,
        text: payload,
        created_at: new Date().toISOString(),
      },
    ]);
  };

  const pushMessage = (
    payload: string,
    extra?: {
      msg_type?: string | null;
      audio_url?: string | null;
      video_note_url?: string | null;
      gift_name?: string | null;
      gift_coins?: number | null;
    }
  ) => {
    if (!me) return;
    maybeFireworks(payload);
    appendLocal(payload);
    sendCloudMessage({ sender_username: me, receiver_username: partner.username, text: payload, ...extra }).catch(
      () => {}
    );
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    if (replyTo) {
      pushMessage(JSON.stringify({ type: 'reply', text: value, replyTo }));
      setReplyTo(null);
    } else {
      pushMessage(value);
    }
  };

  /* ---------- ovozli xabar ---------- */
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!chunksRef.current.length) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => setPendingAudio({ url: String(reader.result), duration: secondsRef.current });
        reader.readAsDataURL(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      secondsRef.current = 0;
      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);
    } catch {
      showToast('Mikrofon uchun ruxsat kerak', 'error');
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const sendAudio = () => {
    if (!pendingAudio) return;
    if (pendingAudio.url.length > 700000) {
      showToast('Ovoz juda uzun - qisqaroq yozing', 'error');
      return;
    }
    const payload = JSON.stringify({ type: 'audio', url: pendingAudio.url, duration: pendingAudio.duration });
    pushMessage(payload, { msg_type: 'audio', audio_url: pendingAudio.url });
    setPendingAudio(null);
  };


  /* ---------- Videoxabar rejimi (old kamera, jonli dumaloq oyna) ---------- */
  const startVideoCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 320, height: 320 },
        audio: true,
      });
      streamRef.current = stream;
      if (videoLiveRef.current) {
        videoLiveRef.current.srcObject = stream;
        try {
          videoLiveRef.current.play();
        } catch {
          /* o'tarsinmas */
        }
      }
      // yozilgan video fragmentini MediaRecorder orqali qayta ishlaydi.
      videoChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      videoRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) videoChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setVideoLive(false);
        if (!videoChunksRef.current.length) return;
        const blob = new Blob(videoChunksRef.current, { type: recorder.mimeType || 'video/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result);
          let url = dataUrl;
          try {
            url = (await uploadMedia(dataUrl, 'media')) || dataUrl;
          } catch {
            /* o'tarsinmas */
          }
          const payload = JSON.stringify({ type: 'video_note', url });
          pushMessage(payload, { msg_type: 'video_note', video_note_url: url });
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      setVideoLive(true);
    } catch {
      showToast('Kamera uchun ruxsat kerak', 'error');
    }
  };

  const stopVideoCapture = () => {
    const recorder = videoRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        /* o'tarsinmas */
      }
    }
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    setVideoLive(false);
  };

  /** Qisqa bosish (1 marta) — Mic ↔ Video rejimi almashadi, uzoq bosib turish — yozib yuboradi. */
  const beginHold = () => {
    if (dragRef.current) return;
    dragRef.current = true;
    holdStartedRef.current = false;
    suppressClickRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (!dragRef.current) return;
      holdStartedRef.current = true;
      if (sendMode === 'audio') startRecording();
      else void startVideoCapture();
    }, 260);
  };

  // Bosib turib qo'yilganda yozib olish to'xtaydi va xabar yuboriladi.
  const endDrag = () => {
    if (!dragRef.current) return;
    dragRef.current = false;
    if (holdTimerRef.current) {
      // Juda qisqa bosildi: yozib olish boshlanmadi — bu oddiy bosish (rejim almashinadi).
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      return;
    }
    if (!holdStartedRef.current) return;
    holdStartedRef.current = false;
    if (sendMode === 'audio') {
      if (!recorderRef.current) return;
      stopRecording();
      autoSendAudioRef.current = true;
    } else {
      if (!videoRecorderRef.current) return;
      stopVideoCapture();
    }
    // Bosib turishdan keyingi click rejimni almashmasin.
    suppressClickRef.current = true;
  };

  useEffect(() => {
    const up = () => endDrag();
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [endDrag]);

  // Ovoz yozilganda dragdan o'chirilganda pending audio bilan xabar yuboriladi.
  useEffect(() => {
    if (autoSendAudioRef.current && !recording && pendingAudio) {
      autoSendAudioRef.current = false;
      sendAudio();
    }
  }, [pendingAudio, recording]);

  /* ---------- Hashamatli hadya ---------- */
  const handleGiftSend = async (gift: GiftDef) => {
    if (!me || !partner.username) return;
    await sendGiftTo({ from: me, to: partner.username, giftName: gift.label, giftCoins: gift.price });
    showToast(`${gift.label} yetkazildi`, 'success');
  };
  /* ---------- harakatlar ---------- */
  const react = (m: CloudMessage, emoji: string) => {
    pushMessage(JSON.stringify({ type: 'reaction', target: m.id, emoji }));
    setReactionFor(null);
  };

  const copy = async (m: CloudMessage) => {
    try {
      await navigator.clipboard.writeText(plainText(m));
      showToast('Nusxalandi', 'success');
    } catch {
      showToast("Nusxalab bo'lmadi", 'error');
    }
    setMenuFor(null);
  };

  const translate = async (m: CloudMessage) => {
    const lang = getLangSafe();
    const target = lang === 'uz' ? 'ru' : lang === 'kz' ? 'kk' : lang;
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(plainText(m))}&langpair=uz|${target}`
      );
      const data = await res.json();
      const out = data?.responseData?.translatedText;
      if (!out) throw new Error('Tarjima topilmadi');
      setTranslations((tr) => ({ ...tr, [m.id]: out }));
    } catch {
      showToast("Tarjima qilib bo'lmadi (internet kerak)", 'error');
    }
    setMenuFor(null);
  };

  const pin = (m: CloudMessage) => {
    pushMessage(JSON.stringify({ type: 'pin', target: m.id }));
    setMenuFor(null);
  };
  const unpin = () => pushMessage(JSON.stringify({ type: 'pin', target: null }));

  const remove = async (m: CloudMessage) => {
    setMenuFor(null);
    if (m.id < 0) {
      setMessages((ms) => ms.filter((x) => x.id !== m.id));
      return;
    }
    const { error } = (await supabase?.from('messages').delete().eq('id', m.id)) ?? { error: null };
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    setMessages((ms) => ms.filter((x) => x.id !== m.id));
    showToast("Xabar o'chirildi", 'success');
  };

  const openForward = (m: CloudMessage) => {
    setMenuFor(null);
    setForwardFor(m);
    fetchProfiles()
      .then((list) => setPeople(list.filter((p) => p.username !== me)))
      .catch(() => {});
  };
  const forward = async (to: string) => {
    if (!forwardFor) return;
    await sendCloudMessage({ sender_username: me, receiver_username: to, text: forwardFor.text }).catch(
      () => {}
    );
    setForwardFor(null);
    showToast('Yuborildi', 'success');
  };

  const sendGif = (url: string) => {
    pushMessage(JSON.stringify({ type: 'gif', url }));
    setGifOpen(false);
    setGifQuery('');
  };

  /* ---------- hisoblash ---------- */
  const parsed = messages.map((m) => ({ m, p: parseMessage(m) }));
  const visible = parsed.filter(({ p }) => p?.type !== 'reaction' && p?.type !== 'pin');
  const reactions: Record<number, string> = {};
  for (const { m, p } of parsed) if (p?.type === 'reaction') reactions[p.target] = p.emoji;
  const pinnedId = [...parsed].reverse().find(({ p }) => p?.type === 'pin')?.p;
  const pinnedTarget = pinnedId && pinnedId.type === 'pin' ? pinnedId.target : null;
  const pinnedMsg = pinnedTarget ? messages.find((m) => m.id === pinnedTarget) : null;

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  const renderContent = (m: CloudMessage, p: Payload | null) => {
    if (p?.type === 'audio') return <AudioBubble audio={p} />;
    if (p?.type === 'video_note') return <VideoNoteBubble url={p.url} />;
    if (p?.type === 'gif') return <img className="cc-gif" src={p.url} alt="GIF" draggable={false} />;
    if (p?.type === 'gift') return <GiftBubble gift={p} />;
    if (p?.type === 'reply')
      return (
        <>
          <span className="cc-quoted">
            <b>@{p.replyTo.username}</b>
            {p.replyTo.text.slice(0, 60)}
          </span>
          <span>{p.text}</span>
        </>
      );
    return <span>{m.text}</span>;
  };

  return (
    <div className="cloud-chat">
      <header className="cc-head">
        {onBack && (
          <button type="button" className="cc-back" onClick={onBack} aria-label="Orqaga">
            <ArrowLeft />
          </button>
        )}
        <button type="button" className="cc-who" onClick={() => navigate(`/profile/${partner.username}`)}>
          <Avatar user={{ username: partner.username, avatar: partner.avatar_url || '' }} size="sm" />
          <div className="cc-user">
            <b>{partner.full_name || partner.username}</b>
            <span className={`cc-status${partnerOnline ? ' on' : ''}`}>
              <i className="cc-status-dot" aria-hidden="true" />
              {partnerOnline ? "Online" : "Yaqinda ko'rilgan"}
            </span>
          </div>
        </button>
      </header>

      {pinnedMsg && (
        <div className="cc-pinned">
          <Pin />
          <span>{plainText(pinnedMsg)}</span>
          <button type="button" onClick={unpin} aria-label="Qadashni olib tashlash">
            <X />
          </button>
        </div>
      )}

      <div className="cc-messages" ref={listRef}>
        {visible.map(({ m, p }) => {
          const mine = m.sender_username === me;
          const EmojiIcon = reactions[m.id] ? reactionIcon(reactions[m.id]) : null;
          const toolsOpen = toolsFor === m.id && reactionFor !== m.id;
          return (
            <div className={`cc-row${mine ? ' mine' : ''}${toolsOpen ? ' tools-open' : ''}`} key={m.id}>
              <div className="cc-tools">
                <button
                  type="button"
                  onClick={() => {
                    setToolsFor(null);
                    setReactionFor(reactionFor === m.id ? null : m.id);
                  }}
                  aria-label="Reaksiya"
                >
                  <Smile />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsFor(null);
                    setReplyTo({ id: m.id, username: m.sender_username, text: plainText(m) });
                  }}
                  aria-label="Javob"
                >
                  <Reply />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsFor(null);
                    setMenuFor(m);
                  }}
                  aria-label="Ko'proq"
                >
                  <MoreVertical />
                </button>
              </div>

              <div
                className={`cc-msg${mine ? ' mine' : ''}${p?.type === 'audio' || p?.type === 'gif' || p?.type === 'video_note' || p?.type === 'gift' ? ' media' : ''}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenuFor(m);
                }}
                onClick={() => setToolsFor(toolsOpen ? null : m.id)}
              >
                {renderContent(m, p)}
                {translations[m.id] && <span className="cc-translation">{translations[m.id]}</span>}
                <span className="cc-meta">
                  <time dateTime={m.created_at}>{msgTime(m.created_at)}</time>
                  {mine && (
                    <span className={`cc-ticks${isReadMsg(m) ? ' read' : ''}`} aria-label={isReadMsg(m) ? "O'qilgan" : "O'qilmagan"}>
                      {isReadMsg(m) ? '✓✓' : '✓'}
                    </span>
                  )}
                </span>
                {EmojiIcon && (
                  <span className="cc-reaction">
                    <EmojiIcon />
                  </span>
                )}
              </div>

              {reactionFor === m.id && (
                <div className="cc-react-panel">
                  {REACTIONS.map(({ emoji, Icon }) => (
                    <button key={emoji} type="button" onClick={() => react(m, emoji)} title={emoji}>
                      <Icon />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {visible.length === 0 && (
          <p className="cc-empty">Suhbatni boshlang - xabar bir shahardan boshqasiga real vaqtda boradi.</p>
        )}
      </div>

      {replyTo && (
        <div className="cc-reply-preview">
          <Reply />
          <div>
            <b>@{replyTo.username}</b>
            <span>{replyTo.text.slice(0, 60)}</span>
          </div>
          <button type="button" onClick={() => setReplyTo(null)} aria-label="Bekor qilish">
            <X />
          </button>
        </div>
      )}

      {videoLive && (
        <div className="cc-video-live">
          <video ref={videoLiveRef} autoPlay muted playsInline />
        </div>
      )}

      {gifOpen && (
        <div className="cc-gif-panel">
          <div className="cc-gif-search">
            <Search />
            <input
              value={gifQuery}
              onChange={(e) => setGifQuery(e.target.value)}
              placeholder="GIF qidirish..."
              aria-label="GIF qidirish"
            />
            <button type="button" onClick={() => setGifOpen(false)} aria-label="Yopish">
              <X />
            </button>
          </div>
          <div className="cc-gif-grid">
            {GIFS.filter((g) => g.label.toLowerCase().includes(gifQuery.toLowerCase())).map((g) => (
              <button type="button" key={g.key} onClick={() => sendGif(g.url)} title={g.label}>
                <img src={g.url} alt={g.label} draggable={false} />
              </button>
            ))}
          </div>
        </div>
      )}

      {pendingAudio ? (
        <div className="cc-audio-preview">
          <audio controls src={pendingAudio.url} />
          <button type="button" className="cc-audio-x" onClick={() => setPendingAudio(null)} aria-label="Bekor qilish">
            <X />
          </button>
          <button type="button" className="cc-audio-send" onClick={sendAudio} aria-label="Yuborish">
            <Send />
          </button>
        </div>
      ) : recording ? (
        <div className="cc-recording">
          <span className="cc-rec-dot" />
          <span className="cc-rec-timer">
            {mm}:{ss}
          </span>
          <span className="cc-rec-wave" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ animationDelay: `${i * -0.08}s` }} />
            ))}
          </span>
          <button type="button" className="cc-rec-stop" onClick={stopRecording} aria-label="To'xtatish">
            <Square fill="currentColor" />
          </button>
        </div>
      ) : (
        <form className="cc-form" onSubmit={send}>
          <button
            type="button"
            className={`cc-gif-btn${gifOpen ? ' on' : ''}`}
            onClick={() => setGifOpen((v) => !v)}
            aria-label="GIF"
          >
            GIF
          </button>
          <GiftButton className="cc-gift-btn" onSend={(gift) => void handleGiftSend(gift)} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('chat.placeholder')}
            maxLength={2000}
            aria-label="Xabar"
          />
          {text.trim() ? (
            <button type="submit" className="cc-send-gradient" aria-label="Yuborish">
              <Send />
            </button>
          ) : (
            <button
              type="button"
              className="cc-send-toggle"
              title={sendMode === 'audio' ? 'Ovozli xabar — bosib turing' : 'Videoxabar — bosib turing'}
              aria-label={sendMode === 'audio' ? 'Ovozli xabar' : 'Videoxabar'}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                setSendMode((m) => (m === 'audio' ? 'video' : 'audio'));
              }}
              onPointerDown={beginHold}
              onPointerUp={endDrag}
            >
              {sendMode === 'audio' ? <Mic size={18} color="#ffffff" /> : <Video size={18} color="#ffffff" />}
            </button>
          )}
        </form>
      )}

      {menuFor && (
        <>
          <div className="cc-menu-backdrop" onClick={() => setMenuFor(null)} />
          <div className="cc-menu">
            <p className="cc-menu-time">
              {new Date(menuFor.created_at).toLocaleString('uz-UZ', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            <button type="button" onClick={() => openForward(menuFor)}>
              <Forward /> Forward
            </button>
            <button type="button" onClick={() => copy(menuFor)}>
              <Copy /> Copy
            </button>
            <button type="button" onClick={() => translate(menuFor)}>
              <Languages /> Translate
            </button>
            <button type="button" onClick={() => pin(menuFor)}>
              <Pin /> Pin
            </button>
            {menuFor.sender_username === me && (
              <button type="button" className="danger" onClick={() => remove(menuFor)}>
                <Trash2 /> Delete
              </button>
            )}
          </div>
        </>
      )}

      {forwardFor && (
        <>
          <div className="cc-menu-backdrop" onClick={() => setForwardFor(null)} />
          <div className="cc-menu cc-forward">
            <p className="cc-menu-time">Kimga yuborish?</p>
            {people.map((person) => (
              <button type="button" key={person.username} onClick={() => forward(person.username)}>
                <Avatar user={{ username: person.username, avatar: person.avatar_url || '' }} size="sm" />
                {person.full_name || person.username}
              </button>
            ))}
            {people.length === 0 && <p className="muted small">Foydalanuvchilar yuklanmoqda...</p>}
          </div>
        </>
      )}
    </div>
  );
}

/** Tarjima uchun tilni xavfsiz o'qish. */
function getLangSafe(): string {
  try {
    return localStorage.getItem('instazamin_lang') || 'uz';
  } catch {
    return 'uz';
  }
}
