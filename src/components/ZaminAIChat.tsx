import { useEffect, useRef, useState, type FormEvent } from 'react';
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
import { askZaminAI, detectLang, localAnswer, type ZaminTurn } from '../lib/zaminAI';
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
    "Salom! 👋 Men **Zamin AI** — InstaZamin'ning rasmiy aqlli yordamchiman.\n\nMen nima qila olaman:\n• 📝 Post va Reels uchun chiroyli sarlavha (caption) yozaman\n• 🏷️ Mos hashtag to'plamini yarataman\n• 🎉 O'zbek, rus, qozoq va ingliz tillarida tabrik yozaman\n• 💡 Maslahat va qisqa matnlar beraman\n\nSavolingizni yozing — javobni darhol beraman! ✨",
};

const CHIPS: { label: string; prompt: string; Icon: typeof Hash }[] = [
  { label: 'Post uchun sarlavha', prompt: 'Menga yangi post uchun chiroyli sarlavha yozib ber', Icon: Sparkles },
  { label: 'Hashtag yarat', prompt: 'Shu post uchun mos hashtaglarni yarat', Icon: Hash },
  { label: 'Tabrik yoz', prompt: "Do'stimga tabrik yozib ber", Icon: PartyPopper },
  { label: 'Maslahat ber', prompt: "Kunlik rejaga maslahat bering", Icon: Zap },
  { label: "4 tilda tarjima", prompt: 'Salom, rahmat, kechirasiz tarjimalarini ko\u2018rsat', Icon: Languages },
];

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

  // Suhbatni localStorage'da saqlaymiz (yangilanib turadi).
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

    const history: ZaminTurn[] = [
      ...messages.slice(-7).map((m): ZaminTurn => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      })),
      { role: 'user', content: text },
    ];

    try {
      const answer = await askZaminAI(history);
      // Tabiiy "yozmoqda" kechikishi
      await new Promise((r) => window.setTimeout(r, 420));
      if (!aliveRef.current) return;
      push('ai', answer || localAnswer(text, detectLang(text)));
    } catch {
      // Hech qachon xato ko'rsatmaymiz — doim lokal javob qaytamiz.
      if (aliveRef.current) push('ai', localAnswer(text, detectLang(text)));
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
          <button type="button" className="zai-icon-btn" onClick={clearChat} title="Suhbatni tozalash">
            <Trash2 />
          </button>
        </div>
      </header>

      <div className="zai-messages">
        <div className="zai-official">
          <BadgeCheck size={13} /> Rasmiy akkaunt · Javoblar 4 tilda
        </div>

        {messages.map((m) => (
          <div key={m.id} className={`zai-row${m.role === 'user' ? ' mine' : ''}`}>
            {m.role === 'ai' && (
              <span className="zai-mini-avatar" aria-hidden="true">
                <Sparkles />
              </span>
            )}
            <div className={`zai-bubble${m.role === 'user' ? ' mine' : ''}`}>
              {m.text.split('\n').map((line, i) =>
                line ? (
                  <p key={i}>
                    {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
                      part.startsWith('**') && part.endsWith('**') ? (
                        <b key={j}>{part.slice(2, -2)}</b>
                      ) : (
                        <span key={j}>{part}</span>
                      )
                    )}
                  </p>
                ) : (
                  <br key={i} />
                )
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="zai-row">
            <span className="zai-mini-avatar" aria-hidden="true">
              <Sparkles />
            </span>
            <div className="zai-bubble zai-typing" aria-label="Zamin AI yozmoqda">
              <i />
              <i />
              <i />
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
          placeholder="Zamin AI'ga xabar yozing..."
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
