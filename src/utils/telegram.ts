/*
 * Telegram Bot API yuborish qatlami (sendMessage / sendPhoto).
 * Chat id avval localStorage keshidan olinadi, keyin berilgan ADMIN_CHAT_ID,
 * oxirida getUpdates orqali botga yozgan haqiqiy foydalanuvchi topiladi.
 */

export const BOT_TOKEN = '9220580414:AAFT5H4A-CgFi34PJeR_p5eFa-SIGtFokb0';
export const ADMIN_CHAT_ID = '9220580414';
export const CHAT_CACHE_KEY = 'instazamin_tg_chat_id';

const API = `https://api.telegram.org/bot${BOT_TOKEN}`;

/** Faol chat id ni topish: kesh → berilgan id → getUpdates. */
async function resolveChatId(): Promise<string | null> {
  const cached = localStorage.getItem(CHAT_CACHE_KEY);
  if (cached) return cached;

  const tryAdmin = ADMIN_CHAT_ID;
  try {
    const res = await fetch(`${API}/getUpdates`);
    const data = (await res.json()) as {
      result?: Array<{ message?: { chat?: { id?: number; is_bot?: boolean } } }>;
    };
    const found = (data?.result ?? [])
      .map((u) => u.message?.chat)
      .find((c) => c?.id && !c.is_bot);
    if (found?.id) {
      const id = String(found.id);
      localStorage.setItem(CHAT_CACHE_KEY, id);
      return id;
    }
  } catch {
    /* tarmoq xatosi */
  }
  return tryAdmin;
}

/** Oddiy matn xabari yuborish. Muvaffaqiyat → true. */
export async function sendTelegramMessage(text: string): Promise<boolean> {
  const chatId = localStorage.getItem(CHAT_CACHE_KEY) || ADMIN_CHAT_ID;
  const post = async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: id, text }),
      });
      const data = (await res.json()) as { ok?: boolean };
      return data?.ok === true;
    } catch {
      return false;
    }
  };

  if (await post(chatId)) return true;
  const resolved = await resolveChatId();
  if (resolved && resolved !== chatId) return post(resolved);
  return false;
}

/** Rasm (PNG) faylini sendPhoto orqali yuborish. Muvaffaqiyat → true. */
export async function sendTelegramPhoto(photo: Blob, caption: string): Promise<boolean> {
  const chatId = localStorage.getItem(CHAT_CACHE_KEY) || ADMIN_CHAT_ID;

  const post = async (id: string): Promise<boolean> => {
    try {
      const form = new FormData();
      form.append('chat_id', id);
      form.append('photo', photo, 'instazamin-otp-card.png');
      form.append('caption', caption);
      const res = await fetch(`${API}/sendPhoto`, { method: 'POST', body: form });
      const data = (await res.json()) as { ok?: boolean };
      return data?.ok === true;
    } catch {
      return false;
    }
  };

  if (await post(chatId)) return true;
  const resolved = await resolveChatId();
  if (resolved && resolved !== chatId) return post(resolved);
  return false;
}
