/*
 * Zamin AI — haqiqiy sun'iy intellekt dvigateli (Real LLM AI).
 *
 * Hech qanday if/else shablon javoblari yo'q: foydalanuvchi nima yozsa
 * (o'zbek, rus, qozoq yoki ingliz tilida) — ochiq va bepul Pollinations AI
 * endpoint'i real modeldan javob qaytaradi.
 *
 * Zaxira zanjiri (hech qachon "Server xatosi" bermaydi):
 *   1) POST  https://text.pollinations.ai/   (model: 'openai')
 *   2) GET   https://text.pollinations.ai/<prompt>  (tez javob uchun zaxira)
 *   3) POST  https://text.pollinations.ai/   (model: 'mistral')
 *   4) Bepul limit to'xtasa — qolgan vaqtni kutib, qayta urinish
 *   5) Barchasi ishlamasa — qisqa, muloyim ulanish xabari (shablon JAVOB emas)
 */

export type ZaminRole = 'system' | 'user' | 'assistant';

export interface ZaminTurn {
  role: ZaminRole;
  content: string;
}

const ENDPOINT = 'https://text.pollinations.ai/';

/** Javob berilishi kerak bo'lgan til. */
export type ZaminAnswerLang = 'uz' | 'uz_cyr' | 'ru' | 'kk' | 'en';

const LANG_NAMES: Record<ZaminAnswerLang, string> = {
  uz: "o'zbek (lotin)",
  uz_cyr: "o'zbek (kirill) — javobni o'zbek lotinida ber",
  ru: 'rus',
  kk: 'qozoq',
  en: 'ingliz',
};

/**
 * Oxirgi foydalanuvchi xabaridan javob tilini aniqlaydi.
 * Bu tahlil (routing) — u shablon javob emas, LLM uchun yo'nalish.
 */
export function detectAnswerLang(text: string): ZaminAnswerLang {
  const t = text.toLowerCase();

  // Kirill yozuv: qozoq va o'zbekcha maxsus harflarni ajratamiz.
  if (/[әғқңөұүһі]/.test(t)) return 'kk';
  if (/[қҳўғ]/.test(t) && !/[ыэъ]/.test(t)) return 'uz_cyr';
  if (/[а-яё]/.test(t)) {
    // O'zbekcha kirill so'zlar bo'lsa — o'zbekcha, aks holda ruscha.
    // Eslatma: JS regexda \b faqat ASCII uchun ishlaydi — kirill uchun qo'lda chegaralaymiz.
    const uzCyrWords = ['мен', 'сиз', 'учун', 'керак', 'ҳақида', 'бир', 'шундай', 'бу', 'ва', 'бордим', 'яна', 'ҳозир', 'ёрдам'];
    const hasUzWord = uzCyrWords.some((w) => new RegExp(`(^|[^а-яё])${w}($|[^а-яё])`).test(t));
    if (hasUzWord && !/[ыэъ]/.test(t)) return 'uz_cyr';
    return 'ru';
  }

  // Lotin yozuv: o'zbekcha va inglizcha so'zlarni solishtiramiz.
  const uzHits = (t.match(/\b(va|men|siz|nima|qanday|uchun|bu|bir|yoz|ber|qil|sarlavha|tabrik|maslahat|salom|rahmat|kerak|hamma|yangi)\b/g) ?? []).length;
  const enHits = (t.match(/\b(the|and|for|with|this|that|please|write|give|make|how|what|caption|post|reels|thanks|hello|help|plan|step)\b/g) ?? []).length;
  const kkLatinHits = (t.match(/\b(және|біз|сіз|қалай|керек|үшін)\b/g) ?? []).length;

  if (kkLatinHits > uzHits && kkLatinHits > enHits) return 'kk';
  if (uzHits >= enHits && uzHits > 0) return 'uz';
  if (enHits > 0) return 'en';
  return 'en';
}

const SYSTEM_PROMPT = [
  "Sen InstaZamin ijtimoiy tarmog'ining rasmiy aqlli yordamchisi Zamin AI san.",
  "Sen katta lug'atga egasan: o'n minglab so'z, ibora va ibtidoiy ifodalarni tushunasan.",
  "Foydalanuvchi qaysi tilda yozsa (O'zbek, Rus, Qozoq yoki Ingliz) — o'sha tilda aniq, samimiy, aqlli va foydali javob ber.",
  "Uzbek tilini lotin va kirill yozuvida ham tushunasan; qozoq tilini kirillda ham tushunasan.",
  "Murakkab matn, lotin-kirill aralash yozuv, qisqartma (slang) va xato yozilgan so'zlarni ham to'g'ri tushun.",
  "Javobni FAQAT foydalanuvchi tilida ber — boshqa tilda aralashmas (kod, raqam va nomlar bundan mustasno).",
  "Javobni qisqa, aniq va amaliy qil: kerak bo'lsa ro'yxat yoki misol keltir.",
].join(' ');

/** Kontekst sifatida yuboriladigan oxirgi suhbat xabarlar soni. */
const CONTEXT_TURNS = 6;
const POST_TIMEOUT_MS = 14000;
const GET_TIMEOUT_MS = 12000;
const MAX_ANSWER_CHARS = 6000;
/** Bepul limit: 1 javob / ~45 soniya — kutish uchun umumiy chek (2 ta tsikl). */
const MAX_WAIT_MS = 95000;
/** Jami javob olish uchun umumiy oxirgi muddat (soniya). */
const ANSWER_DEADLINE_MS = 120000;
/** Limit xabari bo'lsa — kamida shuncha soniya kutamiz. */
const MIN_RETRY_WAIT_S = 4;

interface Attempt {
  /** Real AI javobi topilsa — text to'ldiriladi. */
  text?: string;
  /** Bepul limit to'xtagan bo'lsa — true va taxminiy kutish soniyasi. */
  rateLimited?: boolean;
  waitSec?: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Bepul limit / rate-limit xabari ekanini aniqlaydi (u HTTP 200 bilan keladi). */
function isRateLimited(text: string): boolean {
  return /free limit reached|rate.?limit|too many requests|please wait \d+ seconds|wait \d+ second/i.test(
    text
  );
}

/** "Please wait 38 seconds" kabi matndan kutish soniyasini ajratadi. */
function parseWaitSec(text: string): number {
  const m = text.match(/wait (\d+) second/i);
  const sec = m ? Number.parseInt(m[1], 10) : 45;
  return Number.isFinite(sec) && sec > 0 ? Math.min(sec, 45) : 45;
}

/** Endpoint xatosi/limiti — bu javob emas. */
function isGarbage(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.startsWith('error') ||
    lower.startsWith('internal server error') ||
    lower.startsWith('bad gateway') ||
    lower.startsWith('service unavailable') ||
    lower.startsWith('not found') ||
    /^\d{3}\s+(not found|error|forbidden)/.test(lower) ||
    lower.startsWith('<!doctype') ||
    lower.startsWith('<html')
  );
}

/** Javob matnini tozalaydi; xato/bo'sh javob bo'lsa — null qaytaradi. */
function extractAnswer(raw: string | null): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (!text || text.length > MAX_ANSWER_CHARS) return null;
  if (isRateLimited(text)) return null;

  // JSON ko'rinishidagi javob (choices[0].message.content)
  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text) as {
        choices?: { message?: { content?: string } }[];
        content?: string;
        error?: unknown;
      };
      if (parsed?.error) return null;
      const content = parsed?.choices?.[0]?.message?.content ?? parsed?.content;
      if (typeof content === 'string' && content.trim() && !isRateLimited(content)) {
        return content.trim();
      }
      return null;
    } catch {
      /* JSON emas — xom matn sifatida davom etamiz */
    }
  }

  if (isGarbage(text)) return null;
  return text;
}

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await run(controller.signal);
  } catch {
    // Tarmoq xatosi, timeout yoki bekor qilinlik — jim o'tamiz, zaxira zanjiri davom etadi.
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** HTTP javobni tahlil qiladi: limit → kutish, xato → bo'sh, aks holda → javob. */
function interpret(status: number, body: string | null): Attempt {
  // Bepul limit pollinations'dan HTTP 402/429 ko'rinishida keladi.
  if (status === 402 || status === 429) {
    return { rateLimited: true, waitSec: body ? parseWaitSec(body) : 45 };
  }
  if (body && isRateLimited(body)) return { rateLimited: true, waitSec: parseWaitSec(body) };
  // Boshqa xato statuslari (404, 500, ...) — bu javob emas, zaxiraga o'tamiz.
  if (status < 200 || status >= 300) return {};
  const text = body ? extractAnswer(body) : null;
  return text ? { text } : {};
}

/** 1-usul: POST — to'g'ridan-to'g'ri ochiq AI API (model: 'openai' yoki 'mistral'). */
async function askViaPost(messages: ZaminTurn[], model: string, timeoutMs = POST_TIMEOUT_MS): Promise<Attempt> {
  const res = await withTimeout(Math.max(1000, timeoutMs), async (signal) => {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        referrer: 'instazamin',
        private: true,
      }),
      signal,
    });
    const body = await r.text().catch(() => null);
    return { status: r.status, body };
  });

  if (!res) return {};
  return interpret(res.status, res.body);
}

/** 2-usul: GET — suhbat matni ko'rinishidagi zaxira so'rov (URL uzunligi uchun qisqartiriladi). */
async function askViaGet(
  history: ZaminTurn[],
  timeoutMs = GET_TIMEOUT_MS,
  systemText: string = SYSTEM_PROMPT
): Promise<Attempt> {
  // Uzun dialog GET uchun 404 beradi — faqat tizim + oxirgi xabarlarni qisqartirib yuboramiz.
  const short = history.slice(-2).map((t) => (t.role === 'user' ? `Foydalanuvchi: ${t.content}` : `Zamin AI: ${t.content}`));
  const dialogue = short.join('\n').slice(0, 700);
  const prompt = `${systemText.slice(0, 340)}\n\n${dialogue}\n\nZamin AI:`;

  const res = await withTimeout(Math.max(1000, timeoutMs), async (signal) => {
    const r = await fetch(`${ENDPOINT}${encodeURIComponent(prompt)}`, { signal });
    const body = await r.text().catch(() => null);
    return { status: r.status, body };
  });

  if (!res) return {};
  return interpret(res.status, res.body);
}

/**
 * Foydalanuvchi xabariga haqiqiy AI javob qaytaradi.
 *
 * @param history oxirgi 6 ta suhbat xabari (kontekst sifatida)
 * @returns hech qachon bo'sh qaytmaydi, hech qachon "Server xatosi" yozmaydi
 */
export async function askZaminAI(history: ZaminTurn[]): Promise<string> {
  const context = history.slice(-CONTEXT_TURNS);
  if (!context.length) {
    return "Salom! 👋 Men Zamin AI. Nima haqida suhbatlashmoqchisiz?";
  }

  const lastUser = [...context].reverse().find((t) => t.role === 'user')?.content ?? '';
  const lang = detectAnswerLang(lastUser);
  // Til yo'nalishi LLM ga qo'shiladi (shablon javob emas — faqat to'g'ri tilda javob uchun).
  const system = `${SYSTEM_PROMPT} JAVOB TILI: ${LANG_NAMES[lang]}.`;
  const messages: ZaminTurn[] = [{ role: 'system', content: system }, ...context];
  const deadline = Date.now() + ANSWER_DEADLINE_MS;
  const models = ['openai', 'mistral'];
  let modelIndex = 0;
  let waitedMs = 0;

  // Zaxira zanjiri: POST openai → (limit bo'lsa kutib) → POST mistral → GET zaxira.
  // Har bir urinish qolgan vaqt bilan cheklanadi, shunda umumiy javob vaqti
  // ANSWER_DEADLINE_MS dan oshmaydi (tarmoq timeoutlari ham hisobga olinadi).
  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();
    if (remaining < 2500) break;

    // Asosiy yo'l: ochiq AI API (POST).
    const model = models[modelIndex % models.length];
    const result = await askViaPost(messages, model, Math.min(POST_TIMEOUT_MS, remaining));
    if (result.text) return result.text;

    if (result.rateLimited) {
      // Limitni to'g'ri kutib chiqib, isbotlangan POST endpointga qaytamiz.
      const waitSec = Math.min(
        Math.max(result.waitSec ?? 45, MIN_RETRY_WAIT_S),
        Math.floor((deadline - Date.now()) / 1000),
        Math.floor((MAX_WAIT_MS - waitedMs) / 1000)
      );
      if (waitSec >= 1) {
        await sleep(waitSec * 1000);
        waitedMs += waitSec * 1000;
      }
      continue; // xatoni takrorlamasdan yangi urinish
    }

    // Tarmoq/xato — GET zaxira bilan sinab ko'ramiz.
    const fallback = await askViaGet(
      context,
      Math.min(GET_TIMEOUT_MS, Math.max(1000, deadline - Date.now())),
      system
    );
    if (fallback.text) return fallback.text;

    if (fallback.rateLimited) {
      const waitSec = Math.min(
        Math.max(fallback.waitSec ?? 45, MIN_RETRY_WAIT_S),
        Math.floor((deadline - Date.now()) / 1000),
        Math.floor((MAX_WAIT_MS - waitedMs) / 1000)
      );
      if (waitSec >= 1) {
        await sleep(waitSec * 1000);
        waitedMs += waitSec * 1000;
      }
      continue;
    }

    // Ikkalasi ham ishlamadi — keyingi modelga o'tamiz.
    modelIndex++;
    await sleep(400);
  }

  // Barcha endpointlar mavjud bo'lmasa — muloyim ulanish xabari (AI javobi emas).
  return "Internet aloqasi zaif ko'rinadi 🌐 Iltimos, bir necha soniyadan so'ng qayta yuboring — men doim shu yerda turibman! ✨";
}
