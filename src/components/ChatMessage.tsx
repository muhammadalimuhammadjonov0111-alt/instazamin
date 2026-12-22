import { useState } from 'react';
import { Flame, Frown, Heart, Laugh, Smile, ThumbsUp, Trash2 } from 'lucide-react';
import type { Message } from '../types';
import { EmojiPicker } from './EmojiPicker';
import { StickerView } from './Stickers';
import '../styles/chat.css';

/** Serverdagi emoji qiymatini lucide ikonkasiga aylantiradi. */
const REACTION_ICONS: Record<string, typeof Heart> = {
  '❤️': Heart,
  '😂': Laugh,
  '😮': Smile,
  '😢': Frown,
  '👍': ThumbsUp,
  '🔥': Flame,
};

interface ChatMessageProps {
  message: Message;
  isMine: boolean;
  vanishing?: boolean;
  onReact: (id: number, emoji: string) => void;
  onUnsend: (id: number) => void;
  onOpenPost: (postId: number) => void;
}

/** Bitta chat xabari: matn, rasm, ulashilgan post, reaksiyalar. */
export function ChatMessage({ message, isMine, vanishing = false, onReact, onUnsend, onOpenPost }: ChatMessageProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [burst, setBurst] = useState(0);

  if (message.deleted) {
    return (
      <div className={`msg-wrap ${isMine ? 'right' : 'left'}`}>
        <div className={`msg deleted ${isMine ? 'mine' : 'theirs'}`}>
          <i>Xabar o'chirildi</i>
        </div>
      </div>
    );
  }

  const doubleTap = () => {
    onReact(message.id, '❤️');
    setBurst((b) => b + 1);
  };

  return (
    <div className={`msg-wrap ${isMine ? 'right' : 'left'}${vanishing ? ' vanish-fade' : ''}`}>
      <div
        className={`msg ${isMine ? 'mine' : 'theirs'}${
          message.sticker && !message.text && !message.image && !message.sharedPost ? ' sticker-only' : ''
        }`}
        onDoubleClick={doubleTap}
        title="Ikki marta bosing - yoqtirish"
      >
        {message.image && <img className="msg-img" src={message.image} alt="rasm" />}
        {message.sticker && <StickerView sticker={message.sticker} />}
        {message.sharedPost && (
          <button type="button" className="msg-shared" onClick={() => onOpenPost(message.sharedPost!.id)}>
            <img src={message.sharedPost.image} alt="post" />
            <span>
              <b>@{message.sharedPost.username}</b>
              <br />
              {(message.sharedPost.caption || 'Post').slice(0, 50)}
            </span>
          </button>
        )}
        {message.text && <span className="msg-text">{message.text}</span>}
        {burst > 0 && (
          <span key={burst} className="heart-burst" aria-hidden="true">
            <Heart fill="currentColor" />
          </span>
        )}
      </div>

      {message.reactions.length > 0 && (
        <div className="reactions">
          {message.reactions.map((r) => {
            const Icon = REACTION_ICONS[r.emoji];
            return (
              <span key={r.emoji} className={`reaction${r.mine ? ' mine' : ''}`}>
                {Icon ? <Icon /> : r.emoji}
                {r.count > 1 ? ` ${r.count}` : ''}
              </span>
            );
          })}
        </div>
      )}

      <div className="msg-tools">
        <button type="button" onClick={() => setPickerOpen((v) => !v)} title="Reaksiya">
          <Smile />
        </button>
        {isMine && (
          <button type="button" onClick={() => onUnsend(message.id)} title="O'chirish">
            <Trash2 />
          </button>
        )}
      </div>

      {pickerOpen && (
        <EmojiPicker
          onPick={(emoji) => {
            setPickerOpen(false);
            onReact(message.id, emoji);
          }}
        />
      )}
    </div>
  );
}
