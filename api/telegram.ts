/**
 * Telegram Bot Webhook — InstaZamin (Vercel serverless function).
 *
 * "Do'stlarni Taklif Qilish Tizimi (/ref + Bonus)":
 *  - /start  va  /start ref_<REFERRER_ID>  → Supabase `bot_referrals` jadvali
 *  - Yangi foydalanuvchi saqlanadi (bonus_coins: 100)
 *  - Taklif qilgan do'stga +1 referrals_count, +100 bonus_coins va
 *    darhol Telegram orqali tabrik xabari yuboriladi
 *  - /ref  → shaxsiy havola + statistika (inline tugma orqali ham)
 *
 * Webhook: POST https://instazamin.vercel.app/api/telegram
 * Supabase jadvali: bot_referrals(telegram_id, first_name, username,
 *   referred_by, referrals_count, bonus_coins, ...)
 */

import { createClient } from '@supabase/supabase-js';

/* ------------------------------------------------------------------ */
/*  Konfiguratsiya (env → zaxira qiymatlar)                           */
/* ------------------------------------------------------------------ */

const env: Record<string, string | undefined> =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

const BOT_TOKEN =
  env.TELEGRAM_BOT_TOKEN || '9278495598:AAH9mqgPZqlsILw00krjh7WFR90gQIe783Y';
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const BOT_USERNAME = env.TELEGRAM_BOT_USERNAME || 'instazamin_bot';
const APP_URL = env.APP_URL || 'https://instazamin.vercel.app';

/** Webhook maxfiylik tokeni (setWebhook bilan bir xil bo'lishi kerak). */
const WEBHOOK_SECRET = env.TELEGRAM_WEBHOOK_SECRET || 'instazamin_wh_2027';

const SUPABASE_URL =
  env.SUPABASE_URL || env.VITE_SUPABASE_URL || 'https://xvcocgnoegfgabfzbccy.supabase.co';
const SUPABASE_KEY =
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_ySLasWKqWDw6C7HIPFf_UA_hvRf266_';

/** Server tomonidan Supabase klienti (sessiya saqlanmaydi). */
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

const REF_BONUS = 100; // har bir taklif uchun ZaminCoin bonus
const SIGNUP_BONUS = 100; // yangi foydalanuvchi bonusi

/* ------------------------------------------------------------------ */
/*  Minimal tip'lar (node tur'lari talab qilinmaydi)                   */
/* ------------------------------------------------------------------ */

interface HttpRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  on?(event: 'data', cb: (chunk: unknown) => void): void;
  on?(event: 'end', cb: () => void): void;
}

interface HttpResponse {
  status(code: number): HttpResponse;
  json(payload: unknown): void;
  end?(): void;
}

interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TgChat {
  id: number;
  type: string;
  first_name?: string;
  username?: string;
}

interface TgMessage {
  message_id: number;
  from?: TgUser;
  chat: TgChat;
  text?: string;
  date?: number;
}

interface TgCallbackQuery {
  id: string;
  from: TgUser;
  data?: string;
  message?: TgMessage;
}

interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
}

interface ReferralRow {
  telegram_id: string;
  first_name: string | null;
  username: string | null;
  referred_by: string | null;
  referrals_count: number;
  bonus_coins: number;
}

/* ------------------------------------------------------------------ */
/*  Yordamchilar                                                       */
/* ------------------------------------------------------------------ */

/** Telegram Bot API chaqiruvi. */
async function tg(method: string, payload: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(`${TG_API}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean };
    return data?.ok === true;
  } catch (err) {
    console.error(`[telegram] ${method} xatosi:`, err);
    return false;
  }
}

/** HTML xavfsiz matn (parse_mode: HTML uchun). */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Shaxsiy referral havolasini qurish. */
function referralLink(chatId: string): string {
  return `https://t.me/${BOT_USERNAME}?start=ref_${chatId}`;
}

/** Telegram "ulashish" havolasi. */
function shareUrl(chatId: string): string {
  const text = "🎁 InstaZamin botiga taklif qiling — ikkalamizga +100 ZaminCoin! 🪙";
  return `https://t.me/share/url?url=${encodeURIComponent(referralLink(chatId))}&text=${encodeURIComponent(text)}`;
}

/** Bot yuboradigan asosiy tugmalar (web_app + referral + kanal + ulashish). */
function mainKeyboard(chatId: string): Array<Array<Record<string, unknown>>> {
  return [
    [{ text: '📱 Telegram ichida ochish', web_app: { url: APP_URL } }],
    [{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }],
    [{ text: '📢 Rasmiy Kanal (@instazaminn)', url: 'https://t.me/instazaminn' }],
    [{ text: '🔗 Havolani ulashish', url: shareUrl(chatId) }],
  ];
}

/** "🎁 Do'stlarni taklif qilish" paneli (HTML). */
function refPanelMarkup(referralsCount: number, bonusCoins: number, chatId: string): string {
  return (
    `🎁 <b>Do'stlarni Taklif Qilish Tizimi</b>\n\n` +
    `Har bir taklif qilgan do'stingiz uchun sizga va do'stingizga <b>+${REF_BONUS} ZaminCoin</b> beriladi!\n\n` +
    `👥 Taklif qilgan do'stlaringiz: <b>${referralsCount} ta</b>\n` +
    `💰 Yig'ilgan bonus tangalar: <b>${bonusCoins} ZaminCoin</b>\n\n` +
    `🔗 <b>Sizning shaxsiy havolangiz:</b>\n` +
    `<code>${referralLink(chatId)}</code>`
  );
}

/* ------------------------------------------------------------------ */
/*  Supabase: bot_referrals                                            */
/* ------------------------------------------------------------------ */

/** Foydalanuvchini bazadan olish (yo'q bo'lsa null). */
async function findUser(telegramId: string): Promise<ReferralRow | null> {
  const { data, error } = await sb
    .from('bot_referrals')
    .select('telegram_id, first_name, username, referred_by, referrals_count, bonus_coins')
    .eq('telegram_id', telegramId)
    .maybeSingle();
  if (error) {
    console.error('[telegram] findUser xatosi:', error.message);
    return null;
  }
  return (data as ReferralRow | null) ?? null;
}

/** Yangi foydalanuvchini saqlash (bonus_coins: 100). */
async function insertUser(
  telegramId: string,
  firstName: string,
  username: string | null,
  referredBy: string | null
): Promise<void> {
  const { error } = await sb.from('bot_referrals').insert({
    telegram_id: telegramId,
    first_name: firstName,
    username,
    referred_by: referredBy,
    bonus_coins: SIGNUP_BONUS,
    referrals_count: 0,
  });
  if (error) {
    // 23505 = allaqachon mavjud (parallel /start) — xavfsiz e'tiborsiz
    if (error.code !== '23505') console.error('[telegram] insertUser xatosi:', error.message);
  }
}

/** Ism/username'ni yangilash (keyingi /start da). */
async function updateUserProfile(telegramId: string, firstName: string, username: string | null): Promise<void> {
  const { error } = await sb
    .from('bot_referrals')
    .update({ first_name: firstName, username })
    .eq('telegram_id', telegramId);
  if (error) console.error('[telegram] updateUserProfile xatosi:', error.message);
}

/**
 * Taklif qilgan do'stni mukofotlash:
 *  1) referrals_count +1, bonus_coins +100
 *  2) darhol Telegram'ga tabrik xabari
 */
async function rewardReferrer(referrerId: string, newFriendName: string): Promise<void> {
  const referrer = await findUser(referrerId);
  let referralsCount = 1;
  let bonusCoins = SIGNUP_BONUS + REF_BONUS;

  if (referrer) {
    referralsCount = (referrer.referrals_count || 0) + 1;
    bonusCoins = (referrer.bonus_coins || 0) + REF_BONUS;
    const { error } = await sb
      .from('bot_referrals')
      .update({ referrals_count: referralsCount, bonus_coins: bonusCoins })
      .eq('telegram_id', referrerId);
    if (error) {
      console.error('[telegram] rewardReferrer xatosi:', error.message);
      return; // mukofot yubormaymiz — keyingi urinishda to'g'rilanadi
    }
  } else {
    // Referrer hali bazada yo'q (linkini boshqa joydan olgan bo'lishi mumkin)
    await insertUserProfile(referrerId, referralsCount, bonusCoins);
  }

  await tg('sendMessage', {
    chat_id: referrerId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text:
      `🎉 <b>Tabriklaymiz!</b> Sizning taklif havolangiz orqali yangi do'stingiz (<b>${esc(newFriendName)}</b>) qo'shildi!\n` +
      `💰 Sizga <b>+${REF_BONUS} ZaminCoin</b> bonus berildi!`,
    reply_markup: {
      inline_keyboard: [[{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }]],
    },
  });
}

/** Referrer bazada bo'lmasa — uni mukofot bilan yaratish. */
async function insertUserProfile(telegramId: string, referralsCount: number, bonusCoins: number): Promise<void> {
  const { error } = await sb.from('bot_referrals').insert({
    telegram_id: telegramId,
    first_name: null,
    username: null,
    referred_by: null,
    referrals_count: referralsCount,
    bonus_coins: bonusCoins,
  });
  if (error && error.code !== '23505') {
    console.error('[telegram] insertUserProfile xatosi:', error.message);
  }
}

/* ------------------------------------------------------------------ */
/*  Xabar quruvchilar                                                  */
/* ------------------------------------------------------------------ */

/** Salomlashish xabari (yangi va mavjud foydalanuvchiga). */
function greetingMarkup(firstName: string): string {
  return (
    `👋 Assalomu alaykum, <b>${esc(firstName)}</b>!\n\n` +
    `🇺🇿 <b>InstaZamin</b> — O'zbekistonning zamonaviy ijtimoiy tarmoqi.\n` +
    `Bu yerda do'stlaringiz bilan jonli xonalar, reels va suhbatlar — hammasi bitta joyda.\n\n` +
    `🎁 <b>+${REF_BONUS} ZaminCoin</b> — har bir taklif qilgan do'stingiz uchun!\n\n` +
    `📢 Rasmiy yangiliklar kanali: <a href="https://t.me/instazaminn">@instazaminn</a>`
  );
}

/** Yordam xabari. */
function helpMarkup(): string {
  return (
    `ℹ️ <b>InstaZamin bot — yordam</b>\n\n` +
    `/start — botni ishga tushirish\n` +
    `/ref — taklif havolangiz va bonuslaringiz\n\n` +
    `🎁 Har bir taklif uchun <b>+${REF_BONUS} ZaminCoin</b>!`
  );
}

/* ------------------------------------------------------------------ */
/*  Komanda ishlovchilari                                              */
/* ------------------------------------------------------------------ */

/** /start — referal qayta ishlash + salomlashish. */
async function handleStart(msg: TgMessage): Promise<void> {
  const chatId = String(msg.chat.id);
  const firstName =
    msg.from?.first_name || msg.chat.first_name || msg.from?.username || 'Do`st';
  const username = msg.from?.username || null;

  // /start ref_<REFERRER_ID>  → referrerId
  const rawPayload = (msg.text || '')
    .replace(/^\/start(@[A-Za-z0-9_]+)?/, '')
    .trim();
  let referrerId: string | null = null;
  if (rawPayload.startsWith('ref_')) {
    const candidate = rawPayload.slice(4).trim();
    if (/^\d{3,}$/.test(candidate)) referrerId = candidate;
  }

  const existing = await findUser(chatId);

  if (!existing) {
    await insertUser(chatId, firstName, username, referrerId);

    // Taklif qilgan do'stga +1 / +100 va darhol tabrik xabari
    if (referrerId && referrerId !== chatId) {
      await rewardReferrer(referrerId, firstName);
    }
  } else {
    // Keyingi /start — ism/username'ni yangilaymiz (referral faqat birinchi safar)
    await updateUserProfile(chatId, firstName, username);
  }

  await tg('sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: greetingMarkup(firstName),
    reply_markup: { inline_keyboard: mainKeyboard(chatId) },
  });
}

/** /ref — shaxsiy havola + statistika. */
async function handleRef(chatId: string, firstName?: string, username?: string | null): Promise<void> {
  let row = await findUser(chatId);
  if (!row) {
    // /start'siz kelgan bo'lsa — bazaga qo'shamiz (100 bonus bilan)
    await insertUser(chatId, firstName || 'Do`st', username ?? null, null);
    row = await findUser(chatId);
  }

  await tg('sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: refPanelMarkup(row?.referrals_count || 0, row?.bonus_coins || 0, chatId),
    reply_markup: {
      inline_keyboard: [
        [{ text: '🎁 Havolani ulashish', url: shareUrl(chatId) }],
        [{ text: '📱 Telegram ichida ochish', web_app: { url: APP_URL } }],
        [{ text: '🔙 Boshiga', callback_data: 'home' }],
      ],
    },
  });
}

/** Noma'lum buyruq uchun qisqa javob. */
async function handleUnknown(msg: TgMessage): Promise<void> {
  await tg('sendMessage', {
    chat_id: msg.chat.id,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: helpMarkup(),
    reply_markup: {
      inline_keyboard: [
        [{ text: '🚀 Boshlash', callback_data: 'home' }],
        [{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }],
      ],
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Webhook ishlovchisi                                                */
/* ------------------------------------------------------------------ */

async function processUpdate(update: TgUpdate): Promise<void> {
  // Oddiy matnli xabarlar
  const msg = update.message;
  if (msg && typeof msg.text === 'string' && msg.text.length > 0) {
    const text = msg.text.trim();
    const command = text.split(/\s+/)[0].toLowerCase();

    if (command === '/start') {
      await handleStart(msg);
      return;
    }
    if (command === '/ref') {
      await handleRef(
        String(msg.chat.id),
        msg.from?.first_name || msg.chat.first_name,
        msg.from?.username || null
      );
      return;
    }
    if (command === '/help' || command === '/help@' + BOT_USERNAME) {
      await handleUnknown(msg);
      return;
    }
    // Boshqa matn — private chatda qisqa yordam
    if (msg.chat.type === 'private') {
      await handleUnknown(msg);
    }
    return;
  }

  // Inline tugmalar: 🎁 Do'stlarni taklif qilish / 🔙 Boshiga
  const cb = update.callback_query;
  if (cb) {
    await tg('answerCallbackQuery', { callback_query_id: cb.id });
    const data = cb.data || '';
    const chatId = String(cb.message?.chat.id ?? cb.from.id);

    if (data === 'ref') {
      await handleRef(chatId, cb.from.first_name, cb.from.username || null);
      return;
    }
    if (data === 'home') {
      await tg('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        text: greetingMarkup(cb.from.first_name || cb.from.username || 'Do`st'),
        reply_markup: { inline_keyboard: mainKeyboard(chatId) },
      });
    }
  }
}

/** JSON body o'qish (Vercel avtomatik parse qilmasa — zaxira). */
function readBody(req: HttpRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on?.('data', (chunk) => {
      raw += typeof chunk === 'string' ? chunk : String(chunk);
    });
    req.on?.('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Vercel serverless handler                                          */
/* ------------------------------------------------------------------ */

export default async function handler(req: HttpRequest, res: HttpResponse): Promise<void> {
  // Webhook maxfiylik tokenini tekshirish
  if (WEBHOOK_SECRET) {
    const secret = req.headers['x-telegram-bot-api-secret-token'];
    const provided = Array.isArray(secret) ? secret[0] : secret;
    if (req.method === 'POST' && provided !== WEBHOOK_SECRET) {
      res.status(401).json({ ok: false, error: 'invalid secret token' });
      return;
    }
  }

  if (req.method === 'GET') {
    res.status(200).json({ ok: true, service: 'instazamin-telegram-webhook' });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'method not allowed' });
    return;
  }

  try {
    const update = (await readBody(req)) as TgUpdate;
    if (update && (update.message || update.callback_query)) {
      await processUpdate(update);
      res.status(200).json({ ok: true });
      return;
    }
    res.status(200).json({ ok: true, skipped: true });
  } catch (err) {
    console.error('[telegram] webhook xatosi:', err);
    // Telegram qayta yuborishini ta'minlash uchun 500
    res.status(500).json({ ok: false, error: 'internal error' });
  }
}
