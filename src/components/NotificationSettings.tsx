import { useEffect, useState } from 'react';
import { Bell, BellRing, CheckCircle2, HelpCircle, MonitorSmartphone, Send, XCircle } from 'lucide-react';
import { notificationPermission, requestPushPermission, showPush } from '../lib/pushNotifications';
import '../styles/notification-settings.css';

type Perm = NotificationPermission | 'unsupported';

const STATUS_LABEL: Record<Perm, string> = {
  granted: 'Yoqilgan',
  default: 'Kutilmoqda',
  denied: 'Rad etilgan',
  unsupported: 'Mavjud emas',
};

/**
 * Sozlamalar uchun to'liq bildirishnoma nazorat paneli:
 * holat → ruxsat berish → sinov xabari. Rad etilgan/yo'q holatlar uchun
 * brauzerda qanday qaytarish bo'yicha yo'riqnoma. Doimiy ko'rinadi (100%).
 */
export function NotificationSettings() {
  const [perm, setPerm] = useState<Perm>(() => notificationPermission());
  const [busy, setBusy] = useState(false);
  const [tested, setTested] = useState(false);

  // Brauzerda ruxsat o'zgarsa (boshqa tab/sozlama) — panel avtomatik yangilanadi.
  useEffect(() => {
    const sync = () => setPerm(notificationPermission());
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const granted = await requestPushPermission();
      setPerm(granted ? 'granted' : notificationPermission());
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await showPush('InstaZamin', 'Bu sinov xabari — bildirishnomalar to\'g\'ri ishlayapti!');
      setTested(true);
    } finally {
      setBusy(false);
    }
  };

  const isGranted = perm === 'granted';
  const isDenied = perm === 'denied';
  const isUnsupported = perm === 'unsupported';

  return (
    <div className="notif-settings">
      <div className="ns-head">
        <span className={`ns-icon${isDenied ? ' danger' : isGranted ? ' ok' : ''}`} aria-hidden="true">
          {isGranted ? (
            <CheckCircle2 size={20} color="#34d399" />
          ) : isDenied ? (
            <XCircle size={20} color="#f87171" />
          ) : isUnsupported ? (
            <MonitorSmartphone size={20} color="#94a3b8" />
          ) : (
            <BellRing size={20} color="#fbbf24" />
          )}
        </span>
        <div className="ns-title">
          <h3>Bildirishnomalar</h3>
          <p>Yangi xabar va layklarni o&apos;tkazib yubormang</p>
        </div>
        <span className={`ns-status ns-${perm}`}>{STATUS_LABEL[perm]}</span>
      </div>

      {isGranted && (
        <p className="ns-desc">
          Ruxsat berildi. Endi kimdir yozsa yoki layk qo&apos;ysa — xabar darhol ekraningizga tushadi.
        </p>
      )}

      {perm === 'default' && (
        <p className="ns-desc">
          Telefon ekraniga xabar olish uchun ruxsat bering — so&apos;ng sinov xabari keladi.
        </p>
      )}

      {isDenied && (
        <p className="ns-desc">
          Ruxsat rad etilgan. Qayta yoqish uchun ruxsat brauzer sozlamasida o&apos;zgartiriladi —
          quyidagi yo&apos;riqnoma bo&apos;yicha bajariladi.
        </p>
      )}

      {isUnsupported && (
        <p className="ns-desc">
          Bu brauzer bildirishnomalarni qo&apos;llab-quvvatlamaydi. iPhone/iPad da — saytni
          &quot;Ekraniga qo&apos;shish&quot; orqali ilova sifatida o&apos;rnatib, keyin ruxsat bering.
        </p>
      )}

      <div className="ns-actions">
        {!isGranted && (
          <button type="button" className="ns-btn ns-primary" onClick={enable} disabled={busy || isUnsupported}>
            <Bell size={15} />
            {isDenied ? 'Qayta urinish' : "Xabarlarni yoqish"}
          </button>
        )}

        {isGranted && (
          <button type="button" className="ns-btn ns-primary" onClick={sendTest} disabled={busy}>
            <Send size={15} />
            {tested ? 'Sinov xabari qayta yuborildi' : 'Sinov xabari yuborish'}
          </button>
        )}
      </div>

      {(isDenied || isUnsupported) && (
        <details className="ns-help">
          <summary>
            <HelpCircle size={14} />
            Qanday ruxsat berish kerak
          </summary>
          <ol>
            <li>
              <b>Kompyuter (Chrome / Edge):</b> manzil baridagi qulf ikonkasi →
              &quot;Bildirishnomalar&quot; → &quot;Ruxsat berish&quot;.
            </li>
            <li>
              <b>Android:</b> brauzer menyusi (⋮) → &quot;Sozlamalar&quot; →
              &quot;Bildirishnomalar&quot; → ruxsat berish.
            </li>
            <li>
              <b>iPhone / iPad:</b> &quot;Ulashish&quot; → &quot;Ekraniga qo&apos;shish&quot;, keyin
              telefon Sozlamalari → Bildirishnomalar → ruxsat berish.
            </li>
          </ol>
          <p className="ns-note">
            Ruxsat o&apos;zgargach, sahifaga qaytib kiring — panel avtomatik yangilanadi.
          </p>
        </details>
      )}
    </div>
  );
}
