import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bot,
  Hash,
  Languages,
  PartyPopper,
  Send,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { askZaminAI, type ZaminTurn } from '../services/zaminAi';
import '../styles/zamin-ai.css';

interface ZaminAIMessage {
  id: number;
  role: 'user' | 'ai';
  text: string;
}

interface ZaminAIChatProps {
  onBack?: () => void;
}

const STORAGE_KEY = 'instazamin_zamin_ai_v1';

const WELCOME: ZaminAIMessage = {
  id: 0,
  role: 'ai',
  text:
    "Salom! 👋 Men **Zamin AI** — InstaZamin'ning rasmiy aqlli yordamchiman.\n\nMen haqiqiy sun'iy intellekt bilan ishlayman:\n\n- 📝 Post va Reels uchun chiroyli sarlavha (caption) yozaman\n- 🏷️ Mos hashtag to'plamini yarataman\n- 🎉 O'zbek, rus, qozoq va ingliz tillarida tabrik yozaman\n- 💡 Maslahat, tarjima va istalgan savolga javob beraman\n\nSavolingizni yozing — javobni darhol beraman! ✨",
};

const CHIPS: { label: string; prompt: string; Icon: typeof Hash }[] = [
  { label: 'Post uchun sarlavha', prompt: 'Menga yangi post uchun chiroyli sarlavha yozib ber', Icon: Sparkles },
  { label: 'Hashtag yarat', prompt: 'Shu post uchun mos hashtaglarni yarat', Icon: Hash },
  { label: 'Tabrik yoz', prompt: "Do'stimga tabrik yozib ber", Icon: PartyPopper },
  { label: 'Maslahat ber', prompt: 'Kunlik rejaga maslahat bering', Icon: Zap },
  { label: '4 tilda tarjima', prompt: 'Salom, rahmat, kechirasiz tarjimalarini ko‘rsat', Icon: Languages },
];

/* ---------- yengil Markdown renderer (ro'yxatlar, kod, qalin matn) ---------- */

const INLINE_RE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE_RE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return (
        <code key={i}>{part.slice(1, -1)}</code>
      );
    }
    if ((part.startsWith('**') && part.endsWith('**') && part.length > 3) ||
        (part.startsWith('__') && part.endsWith('__') && part.length > 3)) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (
      (part.startsWith('*') && part.endsWith('*') && part.length > 2) ||
      (part.startsWith('_') && part.endsWith('_') && part.length > 2)
    ) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

const UL_RE = /^\s*[-*•+]\s+/;
const OL_RE = /^\s*\d+[.)]\s+/;
const HEADING_RE = /^(#{1,4})\s+(.*)$/;
const BLOCK_START_RE = /^(#{1,4}\s|```)|^\s*([-*•+]\s|\d+[.)]\s)/;

/** AI javobini chiroyli formatlaydi: sarlavhalar, ro'yxatlar, kod bloklari. */
function renderMarkdown(source: string): ReactNode[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // ``` kod bloklari
    if (/^\s*```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++; // yopuvchi ```
      out.push(
        <pre key={`code-${key++}`}>
          <code>{buf.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // # Sarlavhalar
    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = Math.min(heading[1].length, 4) as 1 | 2 | 3 | 4;
      const Tag = (['h1', 'h2', 'h3', 'h4'] as const)[level - 1];
      out.push(<Tag key={`h-${key++}`}>{renderInline(heading[2].trim())}</Tag>);
      i++;
      continue;
    }

    // Tartibsiz ro'yxat (-, *, •, +)
    if (UL_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length && UL_RE.test(lines[i])) {
        items.push(lines[i].replace(UL_RE, ''));
        i++;
      }
      out.push(
        <ul key={`ul-${key++}`}>
          {items.map((item, k) => (
            <li key={k}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Tartibli ro'yxat (1., 2))
    if (OL_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL_RE.test(lines[i])) {
        items.push(lines[i].replace(OL_RE, ''));
        i++;
      }
      out.push(
        <ol key={`ol-${key++}`}>
          {items.map((item, k) => (
            <li key={k}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Bo'sh qator
    if (!line.trim()) {
      i++;
      continue;
    }

    // Oddiy paragraf — ketma-ket satrlarni birlashtiramiz
    const buf: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !BLOCK_START_RE.test(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    out.push(<p key={`p-${key++}`}>{renderInline(buf.join(' '))}</p>);
  }

  return out;
}

/** Zamin AI — rasmiy aqlli yordamchi suhbatdoshi (direct chat tepasida). */
export function ZaminAIChat({ onBack }: ZaminAIChatProps) {
  const [messages, setMessages] = useState<ZaminAIMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as ZaminAIMessage[]) : null;
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {
      /* buzilgan kesh — yangi suhbat bilan boshlaymiz */
    }
    return [WELCOME];
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const aliveRef = useRef(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(Date.now());

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Mobil ekranda chat ochilganda suzuvchi pastki menyu yashiriladi
  // (kiritish qatori ekran eng pastida to'liq ko'rinsin).
  useEffect(() => {
    document.body.classList.add('zamin-chat-open');
    return () => document.body.classList.remove('zamin-chat-open');
  }, []);

  // Suhbat tarixi localStorage'da saqlanadi (yangilanib turadi).
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* saqlash imkoni bo'lmasa — joriy sessiya davom etadi */
    }
  }, [messages]);

  // Har doim oxirgi xabarga scroll qilamiz.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const push = (role: 'user' | 'ai', text: string) =>
    setMessages((cur) => [...cur, { id: nextIdRef.current++, role, text }]);

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    setInput('');
    push('user', text);
    setBusy(true);

    // AI kontekst sifatida oxirgi 6 ta suhbat xabarini oladi.
    const history: ZaminTurn[] = [
      ...messages.slice(-5).map((m): ZaminTurn => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      })),
      { role: 'user', content: text },
    ];

    try {
      const answer = await askZaminAI(history);
      if (!aliveRef.current) return;
      push('ai', answer);
    } catch {
      // Hech qachon xato ko'rsatmaymiz — muloyim xabar qaytaramiz.
      if (aliveRef.current) {
        push('ai', "Kutilmagan uzilish bo'ldi 🌐 Iltimos, qayta yuboring — men tayyor turibman! ✨");
      }
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send();
  };

  const clearChat = () => {
    setMessages([WELCOME]);
    setInput('');
  };

  return (
    <div className="zai-chat">
      <header className="zai-head">
        <button type="button" className="zai-back" onClick={onBack} aria-label="Orqaga">
          <ArrowLeft />
        </button>
        <span className="zai-avatar" aria-hidden="true">
          <Bot />
          <span className="zai-avatar-glow" />
        </span>
        <div className="zai-user">
          <b>
            Zamin AI <BadgeCheck className="zai-check" size={15} aria-label="Rasmiy akkaunt" />
          </b>
          <span className="zai-status">
            <i className="zai-dot" /> @zamin_ai · Rasmiy Aqlli Yordamchi
          </span>
        </div>
        <div className="zai-head-actions">
          <button
            type="button"
            className="zai-icon-btn"
            onClick={clearChat}
            title="Suhbatni tozalash"
            aria-label="Suhbatni tozalash"
          >
            <Trash2 />
            <span className="zai-clear-label">Suhbatni tozalash</span>
          </button>
        </div>
      </header>

      <div className="zai-messages">
        <div className="zai-official">
          <BadgeCheck size={13} /> Haqiqiy AI · Javoblar 4 tilda
        </div>

        {messages.map((m) => (
          <div key={m.id} className={`zai-row${m.role === 'user' ? ' mine' : ''}`}>
            {m.role === 'ai' && (
              <span className="zai-mini-avatar" aria-hidden="true">
                <Sparkles />
              </span>
            )}
            <div className={`zai-bubble${m.role === 'user' ? ' mine' : ''}`}>
              {m.role === 'ai' ? (
                renderMarkdown(m.text)
              ) : (
                m.text.split('\n').map((line, i) => (line ? <p key={i}>{line}</p> : <br key={i} />))
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="zai-row" aria-live="polite">
            <span className="zai-mini-avatar" aria-hidden="true">
              <Sparkles />
            </span>
            <div className="zai-bubble zai-typing">
              <span className="zai-typing-text">Zamin AI o'ylamoqda</span>
              <span className="zai-typing-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="zai-chips">
        {CHIPS.map(({ label, prompt, Icon }) => (
          <button key={label} type="button" onClick={() => void send(prompt)} disabled={busy}>
            <Icon /> {label}
          </button>
        ))}
      </div>

      <form className="zai-form" onSubmit={onSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Savolingizni yozing..."
          aria-label="Zamin AI xabari"
          maxLength={1200}
        />
        <button type="submit" className="zai-send" disabled={busy || !input.trim()} aria-label="Yuborish">
          <Send />
        </button>
      </form>
    </div>
  );
}
