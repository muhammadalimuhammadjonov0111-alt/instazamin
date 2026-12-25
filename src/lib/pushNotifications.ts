import { supabase } from './supabase';
import {
  parseCloudNotification,
  subscribeCloudMessages,
  subscribeCloudNotifications,
} from './cloud';

/**
 * Bepul Web Notifications — telefon ekraniga xabar (Service Worker orqali).
 * Hech qanday pullik xizmat yo'q: brauzerning o'zi + Supabase Realtime.
 */

const ICON = '/icon-192.png';

type Permission = NotificationPermission | 'unsupported';

/** Joriy ruxsat holati (eski brauzerlarda 'unsupported'). */
export function notificationPermission(): Permission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/** Matnni bildirishnoma uchun qisqartirish. */
function truncate(value: string, max = 140): string {
  const clean = String(value || '').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/* --------- takroriy bildirishnomalarni bloklash (egizak yozuvlar uchun) --------- */

const recentShown = new Map<string, number>();

/** Bir xil xabar 10 soniya ichida ikkinchi marta chiqmasin. */
function shouldShow(key: string): boolean {
  const now = Date.now();
  for (const [k, t] of recentShown) if (now - t > 15000) recentShown.delete(k);
  const last = recentShown.get(key);
  if (last !== undefined && now - last < 10000) return false;
  recentShown.set(key, now);
  return true;
}

/* --------- asosiy chiqarish --------- */

/**
 * Bildirishnomani telefon ekraniga chiqaradi.
 * Avval Service Worker registration (notificationclick shu uchun kerak),
 * yo'q bo'lsa — to'g'ridan-to'g'ri Notification.
 */
export async function showPush(title: string, body: string): Promise<void> {
  if (notificationPermission() !== 'granted') return;
  const options: NotificationOptions = { body, icon: ICON, badge: ICON };
  try {
    if ('serviceWorker' in navigator) {
      let reg = await navigator.serviceWorker.getRegistration();
      // Productionda hali ro'yxatdan o'tmagan bo'lsa — darhol o'natamiz
      // (bildirishnoma bosilganda notificationclick ishlashi uchun).
      if (!reg && import.meta.env.PROD) {
        reg = await navigator.serviceWorker.register('/sw.js');
      }
      if (reg) {
        await reg.showNotification(title, options);
        return;
      }
    }
  } catch {
    /* registration yo'q — to'g'ridan-to'g'ri Notification bilan davom etamiz */
  }
  try {
    new Notification(title, options);
  } catch {
    /* qurilma qo'llab-quvvatlamasa jim o'tamiz */
  }
}

/**
 * Ruxsat so'raydi va ruxsat berilishi bilan birinchi sinov
 * bildirishnomasini chiqaradi. True — ruxsat berildi.
 */
export async function requestPushPermission(): Promise<boolean> {
  const current = notificationPermission();
  if (current === 'granted') return true;
  if (current !== 'default') return false;

  let result: NotificationPermission = 'denied';
  try {
    result = await Notification.requestPermission();
  } catch {
    return false;
  }
  if (result !== 'granted') return false;

  await showPush(
    'InstaZamin',
    '✅ Bildirishnomalar yoqildi! Endi yangi xabarlar ekraningizga keladi.'
  );
  return true;
}

/* --------- Supabase Realtime → telefon ekraniga bildirishnoma --------- */

/**
 * Joriy foydalanuvchi uchun realtime tinglovchilarni ulaydi:
 *  1) `messages` — menga kelgan to'g'ridan-to'g'ri xabar
 *  2) `messages` (receiver = notif:<username>) — layk/kuzatuv kabi bildirishnomalar
 *  3) `notifications` jadvali — to_username bo'yicha server filtri bilan
 *
 * Ruxsat 'granted' bo'lmasa hech narsa qilmaydi. Olib tashlash — qaytariladigan funksiya.
 */
export function subscribePushNotifications(username: string): () => void {
  if (!supabase || !username || notificationPermission() !== 'granted') return () => {};

  const cleanups: Array<() => void> = [];

  // 1) To'g'ridan-to'g'ri xabar (receiver = <username>)
  cleanups.push(
    subscribeCloudMessages(username, (m) => {
      const key = `msg:${m.sender_username}:${m.text}`;
      if (!shouldShow(key)) return;
      void showPush(`💬 ${m.sender_username}`, truncate(m.text));
    })
  );

  // 2) Bildirishnoma-qatorlari (receiver = notif:<username>)
  cleanups.push(
    subscribeCloudNotifications(username, (m) => {
      const n = parseCloudNotification(m);
      const body = n?.text || m.text;
      const from = n?.from || m.sender_username;
      const key = `push:${from}:${body}`;
      if (!shouldShow(key)) return;
      void showPush('🔔 InstaZamin', truncate(body));
    })
  );

  // 3) "notifications" jadvali — qabul qiluvchi bo'yicha server tomonidan
  //    filtrlanadi (to_username), boshqaning bildirishnomasi tushmaydi.
  const channel = supabase
    .channel(`push-notifs-${username}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `to_username=eq.${username}` },
      (payload) => {
        const row = payload.new as { from_username?: string; text?: string };
        const body = String(row.text || '');
        const from = String(row.from_username || '');
        const key = `push:${from}:${body}`;
        if (!shouldShow(key)) return;
        void showPush('🔔 InstaZamin', truncate(body || 'Sizga yangi bildirishnoma keldi'));
      }
    )
    .subscribe();

  cleanups.push(() => {
    void supabase?.removeChannel(channel);
  });

  return () => {
    for (const off of cleanups) {
      try {
        off();
      } catch {
        /* jim o'tkazamiz */
      }
    }
  };
}
