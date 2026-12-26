import { Bot, Send } from 'lucide-react';
import '../styles/channel-button.css';

interface ChannelButtonProps {
  /** Qo'shimcha klass (ixtiyoriy). */
  className?: string;
}

/**
 * "Telegram Kanal (@instazaminn)" va "InstaZamin Bot" — ikkita shisha tugma.
 * O'ng panel va Sozlamalarda bir xil ko'rinishda qo'llanadi.
 * Bosilganda t.me yangi tabda ochiladi.
 */
export function ChannelButton({ className = '' }: ChannelButtonProps) {
  return (
    <div className={`tg-links ${className}`.trim()}>
      <a className="tg-channel" href="https://t.me/instazaminn" target="_blank" rel="noreferrer">
        <Send size={16} />
        Telegram Kanal (@instazaminn)
      </a>
      <a className="tg-channel" href="https://t.me/instazamin_uz_bot" target="_blank" rel="noreferrer">
        <Bot size={16} />
        InstaZamin Bot
      </a>
    </div>
  );
}
