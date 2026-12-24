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
const SYSTEM_PROMPT =
  "Sen InstaZamin ijtimoiy tarmog'ining rasmiy aqlli yordamchisi Zamin AI san. Foydalanuvchi qaysi tilda (O'zbek, Rus, Qozoq yoki Ingliz) yozsa, o'sha tilda aniq, samimiy, aqlli va foydali javob ber.";

/** Kontekst sifatida yuboriladigan oxirgi suhbat xabarlar soni. */
const CONTEXT_TURNS = 6;
const POST_TIMEOUT_MS = 14000;
const GET_TIMEOUT_MS = 12000;
const MAX_ANSWER_CHARS = 6000;
/** Bepul limit: 1 javob / ~45 soniya — kutish uchun umumiy chek. */
const MAX_WAIT_MS = 60000;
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
  const text = body ? extractAnswer(body) : null;
  return text ? { text } : {};
}

/** 1-usul: POST — to'g'ridan-to'g'ri ochiq AI API (model: 'openai' yoki 'mistral'). */
async function askViaPost(messages: ZaminTurn[], model: string): Promise<Attempt> {
  const res = await withTimeout(POST_TIMEOUT_MS, async (signal) => {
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

/** 2-usul: GET — suhbat matni ko'rinishidagi zaxira so'rov. */
async function askViaGet(history: ZaminTurn[]): Promise<Attempt> {
  const dialogue = history
    .map((t) => (t.role === 'user' ? `Foydalanuvchi: ${t.content}` : `Zamin AI: ${t.content}`))
    .join('\n');
  const prompt = `${SYSTEM_PROMPT}\n\n${dialogue}\n\nZamin AI:`;

  const res = await withTimeout(GET_TIMEOUT_MS, async (signal) => {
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

  const messages: ZaminTurn[] = [{ role: 'system', content: SYSTEM_PROMPT }, ...context];
  const started = Date.now();

  // Zaxira zanjiri: openai (POST) → GET → mistral (POST) → GET.
  // Limit to'xtagan bo'lsa — qolgan vaqtni kutib, keyingi urinishga o'tamiz.
  const attempts: (() => Promise<Attempt>)[] = [
    () => askViaPost(messages, 'openai'),
    () => askViaGet(context),
    () => askViaPost(messages, 'mistral'),
    () => askViaGet(context),
  ];

  for (const run of attempts) {
    const result = await run();
    if (result.text) return result.text;

    if (result.rateLimited) {
      const elapsed = Date.now() - started;
      const remaining = Math.floor((MAX_WAIT_MS - elapsed) / 1000);
      const wait = Math.min(Math.max(result.waitSec ?? 45, MIN_RETRY_WAIT_S), remaining);
      if (wait >= MIN_RETRY_WAIT_S) await sleep(wait * 1000);
      else if (elapsed >= MAX_WAIT_MS) break;
    }
  }

  // Barcha endpointlar mavjud bo'lmasa — muloyim ulanish xabari (AI javobi emas).
  return "Internet aloqasi zaif ko'rinadi 🌐 Iltimos, bir necha soniyadan so'ng qayta yuboring — men doim shu yerda turibman! ✨";
}
