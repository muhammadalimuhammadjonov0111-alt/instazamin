/**
 * Admin panel uchun 2 bosqichli kirish himoyasi.
 * Parollar kodda ochiq saqlanmaydi - faqat SHA-256 xeshlari solishtiriladi.
 * Diqqat: bu yengil himoya (mijoz tomonida); to'liq xavfsizlik uchun
 * serverda (Supabase Auth + RLS) tekshirish kerak.
 */
const HASH_1 = 'd8ea5926c79df9424dd658ef4d1b4ec65449e3b032af7217ade7ad9782be277c';
const HASH_2 = '13589bd2189f41a07c97d948c2377d0ab4a12332480a2d8e41df71ce566cf463';
const KEY = 'instazamin_admin_gate';
const FAILS = 'instazamin_admin_fails';

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const TTL = 30 * 60 * 1000; // 30 daqiqa

export function isAdminUnlocked(): boolean {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return false;
  const at = Number(raw);
  if (!at || Date.now() - at > TTL) {
    sessionStorage.removeItem(KEY);
    return false;
  }
  return true;
}

/** Parolni xesh orqali tekshiradi. */
export async function checkAdminStep(step: 1 | 2, value: string): Promise<boolean> {
  const hash = await sha256(value.trim());
  const ok = hash === (step === 1 ? HASH_1 : HASH_2);
  if (!ok) {
    const fails = Number(sessionStorage.getItem(FAILS) || 0) + 1;
    sessionStorage.setItem(FAILS, String(fails));
    // Ketma-ket xatolarda kichik kutish (brute-force'ga qarshi)
    if (fails >= 3) await new Promise((r) => setTimeout(r, 1200));
  } else {
    sessionStorage.removeItem(FAILS);
  }
  return ok;
}

export function unlockAdmin() {
  sessionStorage.setItem(KEY, String(Date.now()));
}

export function lockAdmin() {
  sessionStorage.removeItem(KEY);
}
