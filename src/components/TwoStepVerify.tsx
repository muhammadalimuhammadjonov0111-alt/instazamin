import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { RefreshCw, ShieldCheck, X } from 'lucide-react';
import '../styles/two-step.css';

/*
 * Two-Step Code — animatsiyali 6 xonali OTP tasdiqlash oynasi.
 * Kod ekranda ko'rsatilmaydi: faqat Telegram bot orqali admin ga yuboriladi.
 */

/** Bot token va admin chat id (foydalanuvchi tomonidan berilgan). */
const BOT_TOKEN = '9278495598:AAH9mqgPZqlsILw00krjh7WFR90gQIe783Y';
const ADMIN_CHAT_ID = '9278495598';

const CODE_LEN = 6;
const TTL_MS = 120_000; // 2 daqiqa
const STAGGER_MS = 75; // pastga tushish animatsiyasi
const MAX_ATTEMPTS = 3;
/** Telegram chat id keshi (birinchi /start dan keyin saqlanadi). */
const CHAT_CACHE_KEY = 'instazamin_tg_chat_id';

type Status = 'sending' | 'idle' | 'wrong' | 'success' | 'expired';

/** crypto.getRandomValues bilan mutlaqo tasodifiy 6 xonali kod (oldingi kod bilan hech qachon bir xil emas). */
function generateCode(prev: string | null): string {
  for (let i = 0; i < 32; i++) {
    const buf = new Uint8Array(CODE_LEN);
    crypto.getRandomValues(buf);
    const code = Array.from(buf, (b) => b % 10).join('');
    if (code !== prev) return code;
  }
  // Amaliyotda bo'lmaydi: oldingi kod + 1 (mod 1e6) bilan ham kafolatlaymiz.
  const bumped = String((Number(prev || '000000') + 1) % 1_000_000).padStart(CODE_LEN, '0');
  return bumped;
}

/** Kodni Telegram bot orqali admin ga yuborish (foydalanuvchi, telefon, xona nomi bilan).
 *  Berilgan chat id o'z boti bo'lsa (403), getUpdates orqali haqiqiy chat id topiladi. */
async function sendToTelegram(input: {
  code: string;
  username: string;
  phone: string | null;
  roomTitle: string;
  telegram?: string;
}): Promise<boolean> {
  const lines = [
    '🔐 InstaZamin — Jonli Xona tasdiqlash kodi',
    '',
    `Foydalanuvchi: @${input.username}`,
    input.telegram ? `Telegram: @${input.telegram}` : null,
    `Telefon: ${input.phone || '—'}`,
    `Xona: «${input.roomTitle}»`,
    '',
    `Tasdiqlash kodingiz: ${input.code}`,
    '⏳ Kod 2 daqiqa (120 soniya) amal qiladi.',
  ].filter(Boolean);
  const text = lines.join('\n');
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

  const post = async (chatId: string): Promise<boolean> => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      const data = (await res.json()) as { ok?: boolean };
      return data?.ok === true;
    } catch {
      return false;
    }
  };

  // 1) Keshlangan yoki berilgan chat id.
  let chatId = localStorage.getItem(CHAT_CACHE_KEY) || ADMIN_CHAT_ID;
  if (await post(chatId)) return true;

  // 2) getUpdates orqali botga yozgan haqiqiy foydalanuvchini topamiz.
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates`);
    const data = (await res.json()) as {
      result?: Array<{ message?: { chat?: { id?: number; is_bot?: boolean } } }>;
    };
    const found = (data?.result ?? [])
      .map((u) => u.message?.chat)
      .find((c) => c?.id && !c.is_bot);
    if (found?.id) {
      chatId = String(found.id);
      localStorage.setItem(CHAT_CACHE_KEY, chatId);
      if (await post(chatId)) return true;
    }
  } catch {
    /* tarmoq xatosi */
  }
  return false;
}

export interface TwoStepVerifyProps {
  username: string;
  phone: string | null;
  roomTitle: string;
  telegram?: string;
  /** Kod to'g'ri tasdiqlanganda chaqiriladi (xonani Supabase'ga qo'shish). */
  onVerified: () => void | Promise<void>;
  /** Birinchi kod muvaffaqiyatli yuborilganda. */
  onSent?: () => void;
  onCancel?: () => void;
}

/** 3 + 3 katakchali, dumaloq taymerli, silkinish/yaltirash animatsiyali OTP oynasi. */
export function TwoStepVerify({
  username,
  phone,
  roomTitle,
  telegram,
  onVerified,
  onSent,
  onCancel,
}: TwoStepVerifyProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LEN).fill(''));
  const [status, setStatus] = useState<Status>('sending');
  const [attempts, setAttempts] = useState(0);
  const [remaining, setRemaining] = useState(TTL_MS);
  const [error, setError] = useState('');

  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const codeRef = useRef<string>('');
  const deadlineRef = useRef<number>(0);
  const digitsRef = useRef<string[]>(Array(CODE_LEN).fill(''));
  const statusRef = useRef<Status>('sending');
  const timersRef = useRef<number[]>([]);

  statusRef.current = status;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  };

  const writeDigits = (next: string[]) => {
    digitsRef.current = next;
    setDigits(next);
  };

  /** Yangi unikal kod yaratish + Telegramga yuborish + taymerni qayta ishga tushirish. */
  const startFlow = useCallback(
    async (first: boolean) => {
      clearTimers();
      setStatus('sending');
      statusRef.current = 'sending';
      writeDigits(Array(CODE_LEN).fill(''));
      setAttempts(0);
      setError('');

      const code = generateCode(codeRef.current || null);
      codeRef.current = code;
      deadlineRef.current = Date.now() + TTL_MS;
      setRemaining(TTL_MS);

      const delivered = await sendToTelegram({ code, username, phone, roomTitle, telegram });

      if (statusRef.current !== 'sending') return; // bekor qilingan bo'lsa
      if (!delivered) {
        // Kod yetkazilmadi — botga avval /start yuborish kerak.
        setStatus('expired');
        statusRef.current = 'expired';
        setError('Telegramga yuborilmadi — @instazamin_bot ga /start yuboring, so‘ng “Qayta kod yuborish”');
        return;
      }
      setStatus('idle');
      statusRef.current = 'idle';
      if (first) onSent?.();
      later(() => inputsRef.current[0]?.focus(), 60);
    },
    [username, phone, roomTitle, telegram, onSent]
  );

  // Birinchi kodni yuboramiz.
  useEffect(() => {
    void startFlow(true);
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 120 sonikalik teskari hisoblagich.
  useEffect(() => {
    const id = window.setInterval(() => {
      const left = deadlineRef.current - Date.now();
      setRemaining(Math.max(0, left));
      if (left <= 0 && statusRef.current !== 'success' && statusRef.current !== 'expired') {
        setStatus('expired');
        statusRef.current = 'expired';
        setError('Kod vaqti tugagan (2 daqiqa o‘tdi)');
      }
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  /** 6 ta raqam to'lganda tekshirish. */
  const submit = useCallback(
    (value: string) => {
      if (statusRef.current !== 'idle' || value.length !== CODE_LEN) return;

      if (Date.now() >= deadlineRef.current) {
        setStatus('expired');
        statusRef.current = 'expired';
        setError('Kod vaqti tugagan (2 daqiqa o‘tdi)');
        return;
      }

      if (value === codeRef.current) {
        // TO'G'RI: katakchalar birlashib, yashil neonda yaltiraydi → so'ng xona ochiladi.
        setStatus('success');
        statusRef.current = 'success';
        setError('');
        later(() => {
          void onVerified();
        }, 1000);
        return;
      }

      // NOTO'G'RI: qizil silkinish.
      const nextAttempt = attempts + 1;
      setAttempts(nextAttempt);
      setStatus('wrong');
      statusRef.current = 'wrong';
      setError(
        nextAttempt >= MAX_ATTEMPTS
          ? '3 marta noto‘g‘ri — yangi kod so‘rang'
          : 'Kod noto‘g‘ri! Qayta urinib ko‘ring'
      );
      later(() => {
        if (nextAttempt >= MAX_ATTEMPTS) {
          setStatus('expired');
          statusRef.current = 'expired';
          return;
        }
        writeDigits(Array(CODE_LEN).fill(''));
        setStatus('idle');
        statusRef.current = 'idle';
        inputsRef.current[0]?.focus();
      }, 700);
    },
    [attempts, onVerified]
  );

  const editable = status === 'idle';

  const handleChange = (index: number) => (e: { target: { value: string } }) => {
    if (!editable) return;
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      const cleared = [...digitsRef.current];
      cleared[index] = '';
      writeDigits(cleared);
      return;
    }
    const chars = raw.split('').slice(0, CODE_LEN - index);
    const next = [...digitsRef.current];
    chars.forEach((c, k) => {
      next[index + k] = c;
    });
    writeDigits(next);
    const last = Math.min(index + chars.length, CODE_LEN - 1);
    inputsRef.current[last]?.focus();
    if (next.every(Boolean)) submit(next.join(''));
  };

  const handleKeyDown = (index: number) => (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!editable) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digitsRef.current];
      if (next[index]) {
        next[index] = '';
        writeDigits(next);
      } else if (index > 0) {
        next[index - 1] = '';
        writeDigits(next);
        inputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < CODE_LEN - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  /** Paste: 6 ta raqam har 75ms da animatsiya bilan katakchalarga tushadi. */
  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LEN);
    if (!text) return;
    clearTimers();
    const chars = text.split('');
    chars.forEach((ch, idx) => {
      later(() => {
        const next = [...digitsRef.current];
        next[idx] = ch;
        writeDigits(next);
        inputsRef.current[idx]?.focus();
        if (idx === chars.length - 1) {
          if (chars.length === CODE_LEN) later(() => submit(next.join('')), STAGGER_MS);
        }
      }, idx * STAGGER_MS);
    });
  };

  const resend = () => {
    void startFlow(false);
  };

  const secs = Math.ceil(remaining / 1000);
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  const R = 24;
  const CIRC = 2 * Math.PI * R;
  const progress = Math.max(0, Math.min(1, remaining / TTL_MS));
  const low = remaining <= 30_000;

  return (
    <div className={`tsv tsv-${status}`} onPaste={handlePaste}>
      <div className="tsv-head">
        <span className="tsv-title">
          <ShieldCheck /> Two-Step Code
        </span>
        {onCancel && (
          <button type="button" className="tsv-cancel" onClick={onCancel} aria-label="Bekor qilish">
            <X />
          </button>
        )}
      </div>

      <p className="tsv-hint">
        6 xonali kod <b>Telegram</b> orqali yuborildi — ekranda ko‘rsatilmaydi.
      </p>

      {/* dumaloq SVG halqa taymer */}
      <div className={`tsv-timer${low ? ' low' : ''}`} aria-label={`Qoldi: ${mm}:${ss}`}>
        <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
          <circle className="tsv-ring-track" cx="28" cy="28" r={R} />
          <circle
            className="tsv-ring"
            cx="28"
            cy="28"
            r={R}
            style={{
              strokeDasharray: CIRC,
              strokeDashoffset: CIRC * (1 - progress),
            }}
          />
        </svg>
        <span className="tsv-time">
          {mm}:{ss}
        </span>
      </div>

      {/* [ ] [ ] [ ] — [ ] [ ] [ ] */}
      <div className={`tsv-boxes${status === 'success' ? ' merged' : ''}`} role="group" aria-label="Tasdiqlash kodi">
        {digits.map((d, i) => (
          <Fragment key={i}>
            {i === CODE_LEN / 2 && (
              <span className={`tsv-dash${status === 'success' ? ' hide' : ''}`} aria-hidden="true">
                —
              </span>
            )}
            <input
              ref={(el) => {
                inputsRef.current[i] = el;
              }}
              className="tsv-cell"
              value={d}
              onChange={handleChange(i)}
              onKeyDown={handleKeyDown(i)}
              onFocus={(e) => e.currentTarget.select()}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              disabled={!editable}
              aria-label={`${i + 1}-raqam`}
            />
          </Fragment>
        ))}
      </div>

      {status === 'sending' && <p className="tsv-sending">Kod yuborilmoqda…</p>}

      {error && status !== 'sending' && (
        <p className={`tsv-error${status === 'success' ? ' ok' : ''}`} role="alert">
          {status === 'success' ? 'Tasdiqlandi! Xona ochilmoqda…' : error}
        </p>
      )}

      <button
        type="button"
        className="tsv-resend"
        onClick={resend}
        disabled={status === 'sending' || (status !== 'expired' && remaining > 0)}
      >
        <RefreshCw /> Qayta kod yuborish
      </button>
    </div>
  );
}
