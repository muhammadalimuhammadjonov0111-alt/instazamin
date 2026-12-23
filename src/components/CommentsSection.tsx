import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mic, Send, Square, X } from 'lucide-react';
import { Heart } from 'lucide-react';
import { api } from '../api/client';
import { addCoins } from '../lib/useCoins';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../lib/format';
import type { Comment } from '../types';
import '../styles/comments.css';

interface CommentsSectionProps {
  postId: number;
}

/** Post ostidagi izohlar: yozish, ovozli izoh, javob berish, like, o'chirish. */
export function CommentsSection({ postId }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: number; username: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voice, setVoice] = useState('');
  const [sending, setSending] = useState(false);
  const { showToast } = useToast();

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const discardRef = useRef(false);

  const load = async () => {
    try {
      const data = await api<{ comments: Comment[] }>(`/posts/${postId}/comments`);
      setComments(Array.isArray(data?.comments) ? data.comments : []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value && !voice) return;
    setSending(true);
    try {
      await api(`/posts/${postId}/comments`, {
        method: 'POST',
        body: { text: value, parentId: replyTo?.id ?? null, ...(voice ? { voice } : {}) },
      });
      setText('');
      setVoice('');
      setReplyTo(null);
      addCoins(2);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    } finally {
      setSending(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      discardRef.current = false;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (discardRef.current || !chunksRef.current.length) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => setVoice(String(reader.result));
        reader.readAsDataURL(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      showToast('Mikrofon uchun ruxsat kerak', 'error');
    }
  };

  const stopRecording = (discard = false) => {
    discardRef.current = discard;
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const like = async (id: number) => {
    try {
      const data = await api<{ liked: boolean; likes: number }>(`/comments/${id}/like`, { method: 'POST' });
      setComments((cs) => cs.map((c) => (c.id === id ? { ...c, liked: data.liked, likes: data.likes } : c)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const remove = async (id: number) => {
    try {
      await api(`/comments/${id}`, { method: 'DELETE' });
      setComments((cs) => cs.filter((c) => c.id !== id && c.parent_id !== id));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
    }
  };

  const renderComment = (c: Comment, isReply = false) => (
    <div className={`comment${isReply ? ' reply' : ''}`} key={c.id}>
      <span className="comment-text">
        <b>{c.username}</b>
        {c.text} <span className="time">{timeAgo(c.created_at)}</span>
        {c.voice && <audio className="comment-audio" controls src={c.voice} preload="metadata" />}
      </span>
      <button type="button" className={`comment-like${c.liked ? ' liked' : ''}`} onClick={() => like(c.id)}>
        <Heart fill={c.liked ? 'currentColor' : 'none'} />
        {c.likes ? ` ${c.likes}` : ''}
      </button>
      <button type="button" className="comment-reply" onClick={() => setReplyTo({ id: c.id, username: c.username })}>
        Javob
      </button>
      <button type="button" className="comment-del" onClick={() => remove(c.id)} title="O'chirish">
        <X />
      </button>
    </div>
  );

  const parents = comments.filter((c) => !c.parent_id);

  return (
    <div className="comments-section">
      <div className="comments-list">
        {parents.map((c) => (
          <div key={c.id}>
            {renderComment(c)}
            {comments
              .filter((r) => r.parent_id === c.id)
              .map((r) => (
                <div className="reply-wrap" key={r.id}>
                  {renderComment(r, true)}
                </div>
              ))}
          </div>
        ))}
        {comments.length === 0 && <p className="muted small">Hali izoh yo&apos;q. Birinchi bo&apos;ling!</p>}
      </div>

      {voice && (
        <div className="voice-preview">
          <audio controls src={voice} />
          <button type="button" onClick={() => setVoice('')} aria-label="Ovozni o'chirish">
            <X />
          </button>
        </div>
      )}

      <form className="comment-form" onSubmit={submit}>
        {recording ? (
          <div className="rec-row">
            <span className="rec-dot" />
            <span className="rec-wave" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${i * -0.09}s` }} />
              ))}
            </span>
            <span className="rec-time">
              {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
            </span>
            <button type="button" className="rec-btn stop" onClick={() => stopRecording(false)} aria-label="To'xtatish">
              <Square fill="currentColor" />
            </button>
            <button type="button" className="rec-btn cancel" onClick={() => stopRecording(true)} aria-label="Bekor qilish">
              <X />
            </button>
          </div>
        ) : (
          <>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyTo ? `@${replyTo.username} ga javob...` : 'Izoh yozing...'}
              maxLength={500}
            />
            <button type="button" className="mic-btn" onClick={startRecording} title="Ovozli izoh" aria-label="Ovozli izoh">
              <Mic />
            </button>
            <button type="submit" disabled={sending || (!text.trim() && !voice)} aria-label="Yuborish">
              <Send />
            </button>
          </>
        )}
      </form>
    </div>
  );
}
