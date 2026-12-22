import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, Check } from 'lucide-react';
import { api } from '../api/client';
import { Modal } from './Modal';
import '../styles/forgot-password.css';

interface ForgotPasswordModalProps {
  onClose: () => void;
  onDone?: (email: string) => void;
}

type Step = 'email' | 'reset' | 'done';

/**
 * Parolni tiklash oynasi.
 * Email kiritiladi, kod olinadi (demo rejimda ekranda ko'rsatiladi),
 * so'ng yangi parol o'rnatiladi.
 */
export function ForgotPasswordModal({ onClose, onDone }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api<{ ok: boolean; devCode?: string }>('/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setDevCode(data.devCode ?? null);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/reset-password', {
        method: 'POST',
        body: { email: email.trim(), code: code.trim(), password },
      });
      setStep('done');
      onDone?.(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} className="forgot-modal">
      {step === 'email' && (
        <form className="forgot-form" onSubmit={requestCode}>
          <div className="forgot-icon">
            <Lock />
          </div>
          <h3>Parolni tiklash</h3>
          <p className="muted small">
            Ro&apos;yxatdan o&apos;tgan emailingizni kiriting - tasdiqlash kodini yuboramiz.
          </p>
          <div className="auth-field">
            <span className="auth-field-icon">
              <Mail />
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email manzilingiz"
              autoComplete="email"
              autoFocus
              required
            />
          </div>
          <p className="error">{error}</p>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Bekor qilish
            </button>
            <button type="submit" className="btn-primary" disabled={busy || !email.trim()}>
              {busy ? 'Yuborilmoqda...' : 'Kod yuborish'}
            </button>
          </div>
        </form>
      )}

      {step === 'reset' && (
        <form className="forgot-form" onSubmit={resetPassword}>
          <div className="forgot-icon">
            <Lock />
          </div>
          <h3>Yangi parol</h3>
          <p className="muted small">
            <b>{email}</b> manziliga kod yuborildi. Kodni kiriting va yangi parol o&apos;ylab toping.
          </p>
          {devCode && (
            <div className="forgot-devcode">
              Demo rejim: tasdiqlash kodi <b>{devCode}</b>
            </div>
          )}
          <div className="auth-field">
            <span className="auth-field-icon">
              <Lock />
            </span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6 xonali kod"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              required
            />
          </div>
          <div className="auth-field">
            <span className="auth-field-icon">
              <Lock />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Yangi parol (kamida 6 belgi)"
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              className="auth-field-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <p className="error">{error}</p>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={() => setStep('email')}>
              Orqaga
            </button>
            <button type="submit" className="btn-primary" disabled={busy || code.length < 6 || password.length < 6}>
              {busy ? 'Saqlanmoqda...' : 'Parolni yangilash'}
            </button>
          </div>
        </form>
      )}

      {step === 'done' && (
        <div className="forgot-form forgot-done">
          <div className="forgot-icon success"><Check /></div>
          <h3>Parol yangilandi!</h3>
          <p className="muted small">Endi yangi parolingiz bilan tizimga kiring.</p>
          <button type="button" className="btn-primary" onClick={onClose}>
            Kirish oynasiga qaytish
          </button>
        </div>
      )}
    </Modal>
  );
}
