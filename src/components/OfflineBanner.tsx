import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import '../styles/offline-banner.css';

/** Internet uzilganda yuqorida qizil ogohlantirish banneri. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!offline) return null;
  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <span className="offline-banner-pill">
        <WifiOff size={14} />
        <span>Offline rejim — keshlangan ma'lumotlar</span>
      </span>
    </div>
  );
}
