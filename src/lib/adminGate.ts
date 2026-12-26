import { sendTelegramMessage } from '../utils/telegram';

/**
 * Admin panel uchun 2 bosqichli xavfsiz kirish.
 * 1-bosqich: maxfiy parol (SHA-256 xesh bilan tekshiriladi).
 * 2-bosqich: Telegram bot orqali yuborilgan 6 xonali kod (2 daqiqa).
 */
const PASS_HASH = '2889f546afa7a669a56e12b44b8815913f5f9ed5ad9add4f834a182d4c200504';
const KEY = 'instazamin_admin_gate';
const FAILS = 'instazamin_admin_fails';
const OTP_KEY = 'instazamin_admin_otp';
const TTL = 30 * 60 * 1000; // 30 daqiqa
const OTP_TTL = 2 * 60 * 1000; // 2 daqiqa

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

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

async function registerFail(): Promise<void> {
  const fails = Number(sessionStorage.getItem(FAILS) || 0) + 1;
  sessionStorage.setItem(FAILS, String(fails));
  if (fails >= 3) await new Promise((r) => setTimeout(r, 1200));
}

export async function checkAdminPassword(value: string): Promise<boolean> {
  const hash = await sha256(value.trim());
  const ok = hash === PASS_HASH;
  if (!ok) await registerFail();
  else sessionStorage.removeItem(FAILS);
  return ok;
}

/** 6 xonali kod yaratadi, sessionStorage ga saqlaydi va Telegram botga yuboradi. */
export async function sendAdminOtp(): Promise<boolean> {
  const code = randomCode();
  const hash = await sha256(code);
  sessionStorage.setItem(OTP_KEY, JSON.stringify({ hash, exp: Date.now() + OTP_TTL }));
  const msg = [
    '🔐 InstaZamin Admin Panel — xavfsiz kirish kodi',
    '',
    `Kod: ${code}`,
    '⏳ Amal qilish muddati: 2 daqiqa',
    '',
    'Agar bu siz bo‘lmasangiz, kodni hech kimga bermang.',
  ].join('\n');
  const sent = await sendTelegramMessage(msg);
  return sent;
}

export async function verifyAdminOtp(code: string): Promise<boolean> {
  const raw = sessionStorage.getItem(OTP_KEY);
  if (!raw) return false;
  try {
    const { hash, exp } = JSON.parse(raw) as { hash: string; exp: number };
    if (!exp || Date.now() > exp) {
      sessionStorage.removeItem(OTP_KEY);
      return false;
    }
    const ok = (await sha256(code.trim())) === hash;
    if (ok) {
      sessionStorage.removeItem(OTP_KEY);
      sessionStorage.removeItem(FAILS);
      unlockAdmin();
    } else {
      await registerFail();
    }
    return ok;
  } catch {
    return false;
  }
}

export function unlockAdmin() {
  sessionStorage.setItem(KEY, String(Date.now()));
}

export function lockAdmin() {
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(OTP_KEY);
}

// Backward-compatible export (old AdminGate import)
export async function checkAdminStep(step: 1 | 2, value: string): Promise<boolean> {
  if (step === 1) return checkAdminPassword(value);
  return verifyAdminOtp(value);
}
