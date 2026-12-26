import { useEffect, useState, type FormEvent } from 'react';
import { Bot, ExternalLink, Radio, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createLiveRoom, setRoomActive, subscribeLiveRooms, type LiveRoom } from '../lib/liveRooms';
import { TwoStepVerify } from './TwoStepVerify';
import '../styles/room-creator.css';

const COOLDOWN_MS = 45 * 1000; // qayta yuborish oralig'i

/** Telefon raqamini +998XXXXXXXXX ko'rinishiga keltirish. */
function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`;
  if (digits.startsWith('998') && digits.length === 12) return `+${digits}`;
  return null;
}

/**
 * Sozlamalar yuqorisidagi "Jonli Xona Yaratish (+)" bo'limi.
 * Telefon / Telegram orqali Two-Step Code (6 xonali OTP) tasdiqlanadi,
 * so'ng xona Supabase `live_rooms` jadvaliga tushadi.
 */
export function RoomCreator() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [otpOpen, setOtpOpen] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<LiveRoom | null>(null);
  const [myRooms, setMyRooms] = useState<LiveRoom[]>([]);

  // Har soniyada cooldown taymerini yangilaymiz.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // O'zim ochgan jonli xonalar (yopish mumkin).
  useEffect(() => {
    if (!user?.username) return;
    return subscribeLiveRooms((rooms) =>
      setMyRooms(rooms.filter((r) => r.host_username === user.username))
    );
  }, [user?.username]);

  const cooling = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const tg = telegram.trim().replace(/^@/, '');
  const normalizedPhone = normalizePhone(phone);

  const sendCode = () => {
    if (cooling > 0) return;
    const name = title.trim();
    if (name.length < 3) {
      showToast('Xona nomini kiriting (kamida 3 ta belgi)', 'error');
      return;
    }
    if (!normalizedPhone && !tg) {
      showToast('Telefon raqamini yoki Telegram username kiriting', 'error');
      return;
    }
    setCooldownUntil(Date.now() + COOLDOWN_MS);
    setOtpOpen(true);
    window.open('https://t.me/instazamin_uz_bot', '_blank', 'noopener,noreferrer');
  };

  // OTP to'g'ri tasdiqlanganda — xona Supabase'ga qo'shiladi.
  const handleVerified = async () => {
    if (busy) return;
    setBusy(true);
    const room = await createLiveRoom({
      title: title.trim(),
      host: user?.username || 'foydalanuvchi',
      hostAvatar: user?.avatar || null,
      phone: normalizedPhone,
    });
    setBusy(false);

    if (room) {
      setCreated(room);
      setOtpOpen(false);
      setTitle('');
      setPhone('+998 ');
      setTelegram('');
      showToast('Jonli xona yaratildi — Bosh sahifada ko‘rinadi!', 'success');
    } else {
      showToast('Xona yaratib bo‘lmadi — qayta urinib ko‘ring', 'error');
      setOtpOpen(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (otpOpen) return;
    sendCode();
  };

  const closeRoom = async (room: LiveRoom) => {
    await setRoomActive(room.id, false);
    if (created?.id === room.id) setCreated(null);
    showToast('Xona yopildi', 'success');
  };

  return (
    <div className="card settings-card room-creator">
      <h3>
        <Radio /> Jonli Xona Yaratish <span className="rc-plus">(+)</span>
      </h3>
      <p className="muted small">
        Telefon raqam yoki Telegram username orqali tasdiqlang — xona Bosh sahifadagi “Jonli Xonalar” ro‘yxatiga tushadi.
      </p>

      <form className="rc-form" onSubmit={onSubmit}>
        <label className="rc-field">
          <span>Xona nomi</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Masalan: Kechki suhbat"
            maxLength={60}
            disabled={otpOpen}
          />
        </label>

        <div className="rc-row">
          <label className="rc-field">
            <span>Telefon raqam</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998 90 123 45 67"
              inputMode="tel"
              disabled={otpOpen}
            />
          </label>
          <label className="rc-field">
            <span>Telegram username</span>
            <input
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              placeholder="@username"
              disabled={otpOpen}
            />
          </label>
        </div>

        {!otpOpen && (
          <button type="submit" className="rc-send" disabled={cooling > 0}>
            <Send /> {cooling > 0 ? `Qayta yuborish ${cooling}s` : 'Tasdiqlash kodi yuborish'}
          </button>
        )}
      </form>

      <a
        className="rc-bot-link"
        href="https://t.me/instazamin_uz_bot"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Bot size={16} /> Telegram Botni ochish <ExternalLink size={14} />
      </a>

      {/* Animatsiyali Two-Step Code oynasi (kod ekranda ko'rsatilmaydi) */}
      {otpOpen && (
        <TwoStepVerify
          username={user?.username || 'foydalanuvchi'}
          phone={normalizedPhone}
          roomTitle={title.trim()}
          telegram={tg || undefined}
          onVerified={handleVerified}
          onSent={() => showToast('Tasdiqlash kodi Telegramga yuborildi', 'success')}
          onCancel={() => setOtpOpen(false)}
        />
      )}

      {created && (
        <div className="rc-created">
          <b>{created.title}</b>
          <span className="muted">Faol · Bosh sahifada ko‘rinadi</span>
          <button type="button" onClick={() => void closeRoom(created)}>
            <X /> Yopish
          </button>
        </div>
      )}

      {myRooms.length > 0 && (
        <ul className="rc-my-rooms">
          {myRooms.map((r) => (
            <li key={r.id}>
              <Radio />
              <span>{r.title}</span>
              <button type="button" onClick={() => void closeRoom(r)} aria-label="Xonani yopish">
                <X />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
