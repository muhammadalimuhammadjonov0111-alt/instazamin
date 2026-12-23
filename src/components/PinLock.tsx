import { useState } from 'react';
import { Delete, Lock, ShieldCheck } from 'lucide-react';
import { setPin, unlock, usePin } from '../lib/usePin';
import { setToken } from '../api/client';
import '../styles/pin-lock.css';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/** 4 xonali PIN bilan ilovani qulflash ekrani. */
export function PinLock() {
  const { pin, unlocked } = usePin();
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  if (!pin || unlocked) return null;

  const press = (key: string) => {
    if (key === 'del') {
      setValue((v) => v.slice(0, -1));
      return;
    }
    if (value.length >= 4) return;
    const next = value + key;
    setValue(next);
    setError(false);
    if (next.length === 4) {
      window.setTimeout(() => {
        if (!unlock(next)) {
          setError(true);
          setValue('');
        }
      }, 160);
    }
  };

  return (
    <div className={`pin-lock${error ? ' shake' : ''}`}>
      <span className="pin-brand">InstaZamin</span>
      <span className="pin-icon">
        <Lock />
      </span>
      <h2>Ilova qulflangan</h2>
      <p className="muted small">4 xonali PIN-kodni kiriting</p>

      <div className="pin-dots">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={value.length > i ? 'filled' : ''} />
        ))}
      </div>
      {error && <p className="pin-error">PIN noto&apos;g&apos;ri. Qayta urinib ko&apos;ring.</p>}

      <div className="pin-pad">
        {KEYS.map((key, i) =>
          key === 'del' ? (
            <button type="button" key={i} className="pin-key" onClick={() => press('del')} aria-label="O'chirish">
              <Delete />
            </button>
          ) : key === '' ? (
            <span key={i} />
          ) : (
            <button type="button" key={i} className="pin-key" onClick={() => press(key)}>
              {key}
            </button>
          )
        )}
      </div>

      <p className="pin-hint muted small">
        <ShieldCheck /> PIN faqat shu qurilmada saqlanadi
      </p>

      <button
        type="button"
        className="pin-forgot"
        onClick={() => {
          if (!window.confirm('PIN-kodni unutdingizmi? Qulf olib tashlanadi va hisobdan chiqasiz.')) return;
          setPin('');
          setToken(null);
          localStorage.removeItem('instazamin_profile');
          window.location.reload();
        }}
      >
        PIN esdan chiqdi? Qulfni olib tashlash
      </button>
    </div>
  );
}
