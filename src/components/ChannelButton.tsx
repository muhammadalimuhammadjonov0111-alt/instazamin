import '../styles/channel-button.css';

interface ChannelButtonProps {
  /** Qo'shimcha klass (ixtiyoriy). */
  className?: string;
}

/**
 * "📢 Rasmiy Telegram Kanal (@instazaminn)" — ko'k-oltin shisha tugma.
 * Bosilganda https://t.me/instazaminn yangi tabda ochiladi.
 */
export function ChannelButton({ className = '' }: ChannelButtonProps) {
  return (
    <a
      className={`tg-channel ${className}`.trim()}
      href="https://t.me/instazaminn"
      target="_blank"
      rel="noreferrer"
    >
      📢 Rasmiy Telegram Kanal (@instazaminn)
    </a>
  );
}
