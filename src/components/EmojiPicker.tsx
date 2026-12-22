import { Flame, Frown, Heart, Laugh, Smile, ThumbsUp } from 'lucide-react';
import '../styles/chat.css';

interface EmojiPickerProps {
  onPick: (emoji: string) => void;
}

/** Tezkor reaksiyalar: ko'rinishi lucide ikonkalar, qiymati esa emoji (backend uchun). */
const REACTIONS = [
  { emoji: '❤️', Icon: Heart },
  { emoji: '😂', Icon: Laugh },
  { emoji: '😮', Icon: Smile },
  { emoji: '😢', Icon: Frown },
  { emoji: '👍', Icon: ThumbsUp },
  { emoji: '🔥', Icon: Flame },
];

/** Xabarga reaksiya tanlash uchun kichik ikonka qatori. */
export function EmojiPicker({ onPick }: EmojiPickerProps) {
  return (
    <div className="emoji-picker">
      {REACTIONS.map(({ emoji, Icon }) => (
        <button key={emoji} type="button" onClick={() => onPick(emoji)} aria-label={emoji} title={emoji}>
          <Icon />
        </button>
      ))}
    </div>
  );
}
