import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Smartphone, TriangleAlert } from 'lucide-react';
import { checkAdminPassword, sendAdminOtp, verifyAdminOtp } from '../lib/adminGate';
import '../styles/admin-gate.css';

interface AdminGateProps {
  onUnlock: () => void;
}

/** 2 bosqichli xavfsiz admin kirish: parol + Telegram OTP. */
export function AdminGate({ onUnlock }: AdminGateProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (checking || !value.trim()) return;
    setChecking(true);
    setError('');
    const ok = await checkAdminPassword(value);
    if (!ok) {
      setChecking(false);
      setError("Parol noto'g'ri");
      setValue('');
      return;
    }
    setSending(true);
    const sent = await sendAdminOtp();
    setChecking(false);
    setSending(false);
    if (!sent) {
      setError("Telegram kod yuborilmadi. Bot tokenini va internetni tekshiring.");
      return;
    }
    setStep(2);
    setValue('');
    setError('');
  };

  const submitOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (checking || !value.trim()) return;
    setChecking(true);
    setError('');
    const ok = await verifyAdminOtp(value.trim());
    setChecking(false);
    if (!ok) {
      setError("Kod noto'g'ri yoki muddati tugagan");
      setValue('');
      return;
    }
    onUnlock();
  };

  const resend = async () => {
    if (sending) return;
    setSending(true);
    setError('');
    const sent = await sendAdminOtp();
    setSending(false);
    if (!sent) setError("Kod qayta yuborilmadi. Internetni tekshiring.");
    else setError('');
  };

  return (
    <form className={`admin-gate${error ? ' shake' : ''}`} onSubmit={step === 1 ? submitPassword : submitOtp}>
      <span className="ag-icon">
        <ShieldCheck />
      </span>
      <h3>Xavfsiz kirish</h3>
      <p className="muted small">
        {step === 1 ? '1-bosqich: maxfiy admin parolini kiriting' : '2-bosqich: Telegram botga yuborilgan 6 xonali kod'}
      </p>

      <div className="ag-steps">
        <span className={step === 1 ? 'active' : 'done'}>1</span>
        <i />
        <span className={step === 2 ? 'active' : ''}>2</span>
      </div>

      <div className="ag-field">
        {step === 1 ? <KeyRound /> : <Smartphone />}
        <input
          type={step === 1 ? (show ? 'text' : 'password') : 'text'}
          value={value}
          onChange={(e) => {
            const next = step === 2 ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value;
            setValue(next);
            setError('');
          }}
          placeholder={step === 1 ? 'Maxfiy admin paroli' : '6 xonali kod'}
          autoFocus
          autoComplete="off"
          inputMode={step === 2 ? 'numeric' : 'text'}
          aria-label={step === 1 ? 'Parol' : 'Tasdiqlash kodi'}
        />
        {step === 1 ? (
          <button type="button" onClick={() => setShow((v) => !v)} aria-label="Parolni ko'rsatish">
            {show ? <EyeOff /> : <Eye />}
          </button>
        ) : (
          <button type="button" onClick={resend} disabled={sending} aria-label="Kodni qayta yuborish" className="ag-resend">
            {sending ? <Loader2 className="spin" size={16} /> : 'Qayta'}
          </button>
        )}
      </div>

      {error && (
        <p className="ag-error">
          <TriangleAlert /> {error}
        </p>
      )}

      {step === 2 && !error && (
        <p className="ag-hint">Kod 2 daqiqa amal qiladi. Telegram botingizni tekshiring.</p>
      )}

      <button type="submit" className="btn-primary ag-submit" disabled={!value.trim() || checking || sending}>
        {checking || sending ? <><Loader2 className="spin" size={16} /> Tekshirilmoqda...</> : step === 1 ? 'Davom etish' : 'Kirish'}
      </button>
    </form>
  );
}
