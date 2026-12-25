import { useEffect, useState } from 'react';
import { notificationPermission, requestPushPermission } from '../lib/pushNotifications';
import '../styles/notification-banner.css';

interface NotificationBannerProps {
  /** Qo'shimcha klass (ixtiyoriy). */
  className?: string;
}

/**
 * "🔔 Telefon ekraniga xabarlarni yoqish (Bepul)" — shisha panel.
 * Faqat ruxsat hali so'ralmagan ('default') bo'lsa ko'rinadi.
 * Bosilganda Notification.requestPermission() → birinchi sinov bildirishnomasi.
 */
export function NotificationBanner({ className = '' }: NotificationBannerProps) {
  const [perm, setPerm] = useState(() => notificationPermission());
  const [asking, setAsking] = useState(false);

  // Boshqa tabda ruxsat berilsa — panel avtomatik yopiladi.
  useEffect(() => {
    const sync = () => setPerm(notificationPermission());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  if (perm !== 'default') return null;

  const handleEnable = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const granted = await requestPushPermission();
      setPerm(granted ? 'granted' : 'denied');
    } catch {
      setPerm(notificationPermission());
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className={`notif-banner ${className}`.trim()} role="status">
      <span className="notif-banner-icon" aria-hidden="true">
        🔔
      </span>
      <div className="notif-banner-text">
        <strong>Telefon ekraniga xabarlarni yoqish</strong>
        <span>Bepul — yangi xabarlar va layklar darhol ekraningizga tushadi</span>
      </div>
      <button
        type="button"
        className="notif-banner-btn"
        onClick={handleEnable}
        disabled={asking}
      >
        {asking ? '⏳ Ruxsat so\'ralmoqda…' : '🔔 Telefon ekraniga xabarlarni yoqish (Bepul)'}
      </button>
    </div>
  );
}
