/**
 * Telegram Bot Webhook — InstaZamin (Vercel Serverless Function).
 *
 * Kutubxonasiz: to'g'ridan-to'g'ri fetch orqali Telegram Bot API va
 * Supabase REST API ga murojaat qilinadi — og'ir import yo'q,
 * shuning uchun Vercel Serverless Function tez va xatosiz ishlaydi.
 *
 * Buyruqlar: /start (va /start ref_<ID>), /ref, /top, /help
 * Inline tugmalar: callback_query (ref / top / home)
 *
 * Webhook: POST https://instazamin.vercel.app/api/telegram
 * Maxfiylik: X-Telegram-Bot-Api-Secret-Token: instazamin_wh_2027
 */

/* ---------------- konfiguratsiya (env → zaxira) ---------------- */

const env: Record<string, string | undefined> =
  ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ??
    {}) as Record<string, string | undefined>;

/** Bot tokeni: avval TELEGRAM_BOT_TOKEN env, aks holda ishlaydigan token. */
const BOT_TOKEN =
  env.TELEGRAM_BOT_TOKEN || '9220227741:AAHcsodZuyp23VyKS6Bi2YKtGBdYbV_90sY';
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const BOT_USERNAME = env.TELEGRAM_BOT_USERNAME || 'instazamin_uz_bot';
const APP_URL = env.APP_URL || 'https://instazamin.vercel.app';
const CHANNEL_URL = 'https://t.me/instazaminn';

const SUPABASE_URL =
  env.SUPABASE_URL || env.VITE_SUPABASE_URL || 'https://xvcocgnoegfgabfzbccy.supabase.co';
const SUPABASE_KEY =
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_ySLasWKqWDw6C7HIPFf_UA_hvRf266_';

const REF_BONUS = 100; // har bir taklif uchun ZaminCoin
const SIGNUP_BONUS = 100; // yangi foydalanuvchi bonusi

/** Soxta demo akkauntlar /top reytingida ko'rinmaydi. */
const DEMO_USERS = new Set([
  'zamin_demo',
  'tashkent_vibe',
  'sardor.dev',
  'madina_travel',
  'samarkand_uz',
  'uzb_cars',
  'bukhara_art',
  'dilshod_chef',
  'nilufar_style',
  'it_park_uz',
  'fergana_nature',
]);

/* ---------------- to'g'ridan-to'g'ri fetch yordamchilari ---------------- */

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
    console.error(`[telegram] ${method}:`, err);
    return false;
  }
}

/** Supabase REST API chaqiruvi (SDK'siz). */
async function sb(
  method: string,
  path: string,
  body?: unknown
): Promise<{ ok: boolean; rows: Record<string, unknown>[] }> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    return { ok: res.ok, rows: rows as Record<string, unknown>[] };
  } catch (err) {
    console.error('[telegram] Supabase:', err);
    return { ok: false, rows: [] };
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

/** Raqamlarni 1 234 ko'rinishida ajratish. */
function fmtNum(n: number): string {
  return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Shaxsiy referral havolasi. */
function referralLink(chatId: string): string {
  return `https://t.me/${BOT_USERNAME}?start=ref_${chatId}`;
}

/** Telegram "ulashish" havolasi. */
function shareUrl(chatId: string): string {
  const text = "🎁 InstaZamin botiga taklif qiling — ikkalamizga +100 ZaminCoin! 🪙";
  return `https://t.me/share/url?url=${encodeURIComponent(referralLink(chatId))}&text=${encodeURIComponent(text)}`;
}

/* ---------------- xabar quruvchilari ---------------- */

/** Salomlashish xabari + asosiy tugmalar. */
function greetingMarkup(firstName: string): string {
  return (
    `👋 Assalomu alaykum, <b>${esc(firstName)}</b>!\n\n` +
    `🇺🇿 <b>InstaZamin</b> — O'zbekistonning zamonaviy ijtimoiy tarmoqi.\n` +
    `Bu yerda do'stlaringiz bilan jonli xonalar, reels va suhbatlar — hammasi bitta joyda.\n\n` +
    `🎁 <b>+${REF_BONUS} ZaminCoin</b> — har bir taklif qilgan do'stingiz uchun!\n\n` +
    `📢 Rasmiy yangiliklar kanali: <a href="${CHANNEL_URL}">@instazaminn</a>`
  );
}

function mainKeyboard(chatId: string): Array<Array<Record<string, unknown>>> {
  return [
    [{ text: '📱 Telegram ichida ochish', web_app: { url: APP_URL } }],
    [{ text: '📢 Rasmiy Kanal (@instazaminn)', url: CHANNEL_URL }],
    [{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }],
    [{ text: '🏆 Top-10 Reyting', callback_data: 'top' }],
  ];
}

/** /ref — shaxsiy havola + statistika paneli. */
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

/** /help — buyruqlar ro'yxati. */
function helpMarkup(): string {
  return (
    `ℹ️ <b>InstaZamin bot — yordam</b>\n\n` +
    `/start — botni ishga tushirish\n` +
    `/ref — taklif havolangiz va bonuslaringiz\n` +
    `/top — eng boy foydalanuvchilar reytingi\n` +
    `/help — shu xabar\n\n` +
    `🎁 Har bir taklif uchun <b>+${REF_BONUS} ZaminCoin</b>!`
  );
}

/** /top — eng ko'p do'st taklif qilganlar reytingi. */
function topMarkup(rows: Record<string, unknown>[]): string {
  const medals = ['🥇', '🥈', '🥉'];
  const lines = rows.map((r, i) => {
    const name = String(r.username || r.first_name || 'foydalanuvchi');
    const refs = Number(r.referrals_count || 0);
    const coins = Number(r.bonus_coins || 0);
    const mark = medals[i] || `${i + 1}.`;
    const display = String(r.username || '').trim() ? `@${esc(String(r.username))}` : `<b>${esc(String(r.first_name || 'Foydalanuvchi'))}</b>`;
    return `${mark} ${display} — ${refs} ta do'st • ${fmtNum(coins)} 🪙`;
  });
  return (
    `🏆 <b>Top-10 Reyting</b> — eng ko'p do'st taklif qilganlar\n\n` +
    (lines.length ? lines.join('\n') : "Hozircha ma'lumot yo'q. Birinchi bo'lib do'stingizni taklif qiling!") +
    `\n\n🎁 Har bir taklif uchun +${REF_BONUS} ZaminCoin!` +
    `\n📢 Kanal: <a href="${CHANNEL_URL}">@instazaminn</a>`
  );
}

function topKeyboard(): Array<Array<Record<string, unknown>>> {
  return [
    [{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }],
    [{ text: '🔙 Boshiga', callback_data: 'home' }],
  ];
}

/* ---------------- Supabase: bot_referrals ---------------- */

async function findUser(telegramId: string): Promise<Record<string, unknown> | null> {
  const { rows } = await sb(
    'GET',
    `bot_referrals?telegram_id=eq.${encodeURIComponent(telegramId)}&select=*&limit=1`
  );
  return rows[0] || null;
}

async function insertUser(
  telegramId: string,
  firstName: string,
  username: string | null,
  referredBy: string | null
): Promise<void> {
  const { ok } = await sb('POST', 'bot_referrals', {
    telegram_id: telegramId,
    first_name: firstName,
    username,
    referred_by: referredBy,
    bonus_coins: SIGNUP_BONUS,
    referrals_count: 0,
  });
  if (!ok) console.error('[telegram] insertUser muvaffaqiyatsiz');
}

async function sealReferrer(
  telegramId: string,
  referralsCount: number,
  bonusCoins: number
): Promise<void> {
  const { ok } = await sb('POST', 'bot_referrals', {
    telegram_id: telegramId,
    first_name: null,
    username: null,
    referred_by: null,
    referrals_count: referralsCount,
    bonus_coins: bonusCoins,
  });
  if (!ok) console.error('[telegram] sealReferrer muvaffaqiyatsiz');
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
    referralsCount = Number(referrer.referrals_count || 0) + 1;
    bonusCoins = Number(referrer.bonus_coins || 0) + REF_BONUS;
    const { ok } = await sb(
      'PATCH',
      `bot_referrals?telegram_id=eq.${encodeURIComponent(referrerId)}`,
      { referrals_count: referralsCount, bonus_coins: bonusCoins }
    );
    if (!ok) {
      console.error('[telegram] rewardReferrer PATCH muvaffaqiyatsiz');
      return;
    }
  } else {
    // Referrer hali bazada yo'q — mukofot bilan yaratamiz.
    await sealReferrer(referrerId, referralsCount, bonusCoins);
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

/* ---------------- buyruq ishlovchilari ---------------- */

/** /start — referal qayta ishlash + salomlashish (yangi va mavjudga). */
async function handleStart(msg: Record<string, any>): Promise<void> {
  const chatId = String(msg.chat.id);
  const from = msg.from || {};
  const firstName = from.first_name || msg.chat.first_name || from.username || 'Do`st';
  const username = from.username || null;

  // /start ref_<REFERRER_ID>
  const rawPayload = String(msg.text || '')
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
    // Taklif qilgan do'stga +1 / +100 va darhol tabrik xabari.
    if (referrerId && referrerId !== chatId) {
      await rewardReferrer(referrerId, firstName);
    }
  } else {
    // Keyingi /start — ism/username yangilanadi (referral faqat birinchi safar).
    await sb('PATCH', `bot_referrals?telegram_id=eq.${encodeURIComponent(chatId)}`, {
      first_name: firstName,
      username,
    });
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
async function handleRef(
  chatId: string,
  firstName?: string,
  username?: string | null
): Promise<void> {
  let row = await findUser(chatId);
  if (!row) {
    await insertUser(chatId, firstName || 'Do`st', username ?? null, null);
    row = await findUser(chatId);
  }

  await tg('sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: refPanelMarkup(
      Number(row?.referrals_count || 0),
      Number(row?.bonus_coins || 0),
      chatId
    ),
    reply_markup: {
      inline_keyboard: [
        [{ text: '🎁 Havolani ulashish', url: shareUrl(chatId) }],
        [{ text: '🏆 Reyting (/top)', callback_data: 'top' }],
        [{ text: '📱 Telegram ichida ochish', web_app: { url: APP_URL } }],
        [{ text: '🔙 Boshiga', callback_data: 'home' }],
      ],
    },
  });
}

/** /top — bot_referrals bo'yicha eng ko'p do'st taklif qilganlar. */
async function handleTop(chatId: string): Promise<void> {
  const { rows } = await sb(
    'GET',
    'bot_referrals?select=telegram_id,first_name,username,referrals_count,bonus_coins&order=referrals_count.desc,bonus_coins.desc&limit=10'
  );
  const top = rows.slice(0, 10);

  await tg('sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: topMarkup(top),
    reply_markup: { inline_keyboard: topKeyboard() },
  });
}

/** /help va noma'lum xabarlar uchun. */
async function handleHelp(chatId: string): Promise<void> {
  await tg('sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: helpMarkup(),
    reply_markup: {
      inline_keyboard: [
        [{ text: '🚀 Boshlash', callback_data: 'home' }],
        [{ text: "🎁 Do'stlarni taklif qilish", callback_data: 'ref' }],
        [{ text: '🏆 Reyting (/top)', callback_data: 'top' }],
      ],
    },
  });
}

/** Oddiy matn/savolga bepul AI orqali javob (askSmartAI). */
async function handleAiReply(chatId: string, text: string, firstName?: string): Promise<void> {
  const prompt =
    `Sen InstaZamin rasmiy aqlli AI yordamchisisan. Foydalanuvchiga o'zbek tilida aniq, samimiy va foydali javob ber. ` +
    `InstaZamin - O'zbekiston ijtimoiy tarmoqi: postlar, reels, jonli xona, chat, bozor va VIP imkoniyatlar. ` +
    `Foydalanuvchi ismi: ${firstName || "Do'st"}. ` +
    `Foydalanuvchi savoli: ${text}\n\n` +
    `Javobni o'zbek tilida, qisqa, aniq, do'stona va foydali qilib yoz. Kerak bo'lsa punktlar bilan yoz.`;

  // 1) "yozmoqda..." ko'rsatish
  await tg('sendChatAction', { chat_id: chatId, action: 'typing' });

  // 2) pollinations orqali javob (6 soniya timeout)
  let answer: string | null = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, {
      signal: controller.signal,
      headers: { Accept: 'text/plain' },
    });
    clearTimeout(timer);
    const t = (await res.text()).trim();
    if (t) answer = t;
  } catch {
    // timeout / xato — fallback ga tushir
  }

  // 3) fallback: popcat (hech qachon jim turmasdan javob)
  if (!answer) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`https://api.popcat.xyz/chatbot?msg=${encodeURIComponent(prompt)}`, {
        signal: controller.signal,
        headers: { Accept: 'text/plain' },
      });
      clearTimeout(timer);
      const t = (await res.text()).trim();
      if (t) answer = t;
    } catch {
      // e'tibot
    }
  }

  if (!answer) answer = "Kechirasiz, hozir javob bera olmadim. Qayta urinib ko'ring.";
  await tg('sendMessage', {
    chat_id: chatId,
    text: answer.slice(0, 3800),
    disable_web_page_preview: true,
  });
}

/* ---------------- webhook qayta ishlash ---------------- */

async function processUpdate(update: Record<string, any>): Promise<void> {
  // Oddiy matnli xabarlar: /start, /ref, /top, /help
  const msg = update.message;
  if (msg && typeof msg.text === 'string' && msg.text.trim().length > 0) {
    const text = msg.text.trim();
    const first = text.split(/\s+/)[0] || '';
    const command = first.toLowerCase().split('@')[0]; // /start@bot → /start
    const chatId = String(msg.chat.id);

    switch (command) {
      case '/start':
        await handleStart(msg);
        return;
      case '/ref':
        await handleRef(chatId, msg.from?.first_name, msg.from?.username || null);
        return;
      case '/top':
        await handleTop(chatId);
        return;
      case '/help':
        await handleHelp(chatId);
        return;
      default:
        if (msg.chat.type === 'private') await handleAiReply(chatId, text, msg.from?.first_name);
        return;
    }
  }

  // Inline tugmalar: callback_query
  const cb = update.callback_query;
  if (cb) {
    await tg('answerCallbackQuery', { callback_query_id: cb.id });
    const data = String(cb.data || '');
    const chatId = String(cb.message?.chat?.id ?? cb.from?.id);

    if (data === 'ref') {
      await handleRef(chatId, cb.from?.first_name, cb.from?.username || null);
      return;
    }
    if (data === 'top') {
      await handleTop(chatId);
      return;
    }
    if (data === 'home') {
      await tg('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        text: greetingMarkup(cb.from?.first_name || cb.from?.username || 'Do`st'),
        reply_markup: { inline_keyboard: mainKeyboard(chatId) },
      });
    }
  }
}

/** JSON body o'qish (Vercel avtomatik parse qilsa — req.body). */
function readBody(req: any): Promise<Record<string, any>> {
  if (req && req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve) => {
    let raw = '';
    let done = false;
    const finish = (value: Record<string, any>) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    // Xavfsizlik: 'end' hech qachon kelmasa ham javob qaytarilsin (4 soniya).
    const timer = setTimeout(() => finish({}), 4000);
    req?.on?.('data', (chunk: unknown) => {
      raw += typeof chunk === 'string' ? chunk : String(chunk);
    });
    req?.on?.('end', () => {
      clearTimeout(timer);
      try {
        finish(raw ? JSON.parse(raw) : {});
      } catch {
        finish({});
      }
    });
  });
}

/* ---------------- Vercel serverless handler ---------------- */

export default async function handler(req: any, res: any): Promise<any> {
  if (req?.method === 'GET') {
    return res.status(200).json({ ok: true, bot: 'InstaZamin AI Active' });
  }

  if (req?.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }

  try {
    const update = await readBody(req);
    if (update && (update.message || update.callback_query)) {
      await processUpdate(update);
    }
  } catch (err) {
    // Xatolik bo'lsa ham Telegram qayta urinishiga yo'l qo'ymaslik uchun 200.
    console.error('[telegram] webhook xatosi:', err);
  }

  return res.status(200).json({ ok: true });
}
