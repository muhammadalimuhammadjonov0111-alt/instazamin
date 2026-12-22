import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseCloudNotification, subscribeCloudMessages, subscribeCloudNotifications } from '../lib/cloud';
import { bumpCloudNotifUnread, bumpCloudUnread } from '../lib/useCloudUnread';

/** Mayin ikki tonli xabar ovozi (Web Audio). */
function playPing() {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = now + i * 0.11;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.045, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.4);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    /* brauzer audio ruxsat bermagan bo'lishi mumkin */
  }
}

/**
 * Butun sayt bo'ylab: boshqa foydalanuvchidan kelgan bulutli xabar uchun
 * Toast banner, mayin ovoz va o'qilmaganlar hisobini oshiradi.
 */
export function CloudNotifications() {
  const { user } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (!user) return;
    return subscribeCloudMessages(user.username, (m) => {
      let preview = m.text;
      try {
        const data = JSON.parse(m.text);
        // reaksiya/qadash kabi boshqaruv xabarlari bildirishnoma chiqarmaydi
        if (data?.type === 'reaction' || data?.type === 'pin') return;
        if (data?.type === 'audio') preview = 'Ovozli xabar';
        else if (data?.type === 'gif') preview = 'GIF';
        else if (data?.type === 'reply') preview = data.text;
      } catch {
        /* oddiy matn */
      }
      showToast(`${m.sender_username}: ${preview}`, 'success');
      playPing();
      bumpCloudUnread();
    });
  }, [user, showToast]);

  // Like / izoh / obuna bildirishnomalari (bulutdan)
  useEffect(() => {
    if (!user) return;
    return subscribeCloudNotifications(user.username, (m) => {
      const notif = parseCloudNotification(m);
      if (!notif) return;
      bumpCloudNotifUnread();
      showToast(notif.text, 'success');
    });
  }, [user, showToast]);

  return null;
}
