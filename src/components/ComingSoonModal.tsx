import { useEffect } from 'react';
import { Clock, Sparkles } from 'lucide-react';
import '../styles/coming-soon.css';

interface ComingSoonModalProps {
  onClose?: () => void;
}

/** Yagona key topilgan vosita oynatmaydi. */
export function ComingSoonModal({ onClose }: ComingSoonModalProps) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="coming-soon-overlay"
      onMouseDown={(e) => {
        if (onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="coming-soon-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Tez kunda ishga tushadigan vosita"
      >
        <header className="coming-soon-header">
          <span className="coming-soon-header-icons">
            <Clock size={18} />
            <Sparkles size={18} />
          </span>
        </header>
        <h2 className="coming-soon-title">⏳ Onlayn karta to'lovlari tez kunda ishga tushadi!</h2>
        <p className="coming-soon-text">Hozirda Uzcard / Humo va xalqaro to'lov tizimlarini rasmiy ulash ishlari olib borilmoqda. Ungacha InstaZamin'ning barcha asosiy imkoniyatlaridan 100% bepul foydalanishingiz mumkin!</p>
        <div className="coming-soon-actions">
          <button type="button" className="coming-soon-btn coming-soon-btn-primary">
            Tushunarli
          </button>
          <a
            className="coming-soon-btn coming-soon-btn-secondary"
            href="https://t.me/instazaminn"
            target="_blank"
            rel="noopener noreferrer"
          >
            📢 Yangiliklar uchun @instazaminn kanaliga o'tish
          </a>
        </div>
      </div>
    </div>
  );
}

export default ComingSoonModal;
