import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, TriangleAlert } from 'lucide-react';
import { checkAdminStep, unlockAdmin } from '../lib/adminGate';
import '../styles/admin-gate.css';

interface AdminGateProps {
  onUnlock: () => void;
}

/** Ikki bosqichli parol bilan admin panelga kirish. */
export function AdminGate({ onUnlock }: AdminGateProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    const ok = await checkAdminStep(step, value);
    setChecking(false);
    if (!ok) {
      setError(true);
      setValue('');
      return;
    }
    if (step === 1) {
      setStep(2);
      setValue('');
      setError(false);
      return;
    }
    unlockAdmin();
    onUnlock();
  };

  return (
    <form className={`admin-gate${error ? ' shake' : ''}`} onSubmit={submit}>
      <span className="ag-icon">
        <ShieldCheck />
      </span>
      <h3>Maxfiy bo&apos;lim</h3>
      <p className="muted small">Ikki bosqichli parolni kiriting</p>

      <div className="ag-steps">
        <span className={step === 1 ? 'active' : 'done'}>1</span>
        <i />
        <span className={step === 2 ? 'active' : ''}>2</span>
      </div>

      <div className="ag-field">
        <KeyRound />
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          placeholder={step === 1 ? '1-bosqich paroli' : '2-bosqich paroli'}
          autoFocus
          autoComplete="off"
          aria-label="Parol"
        />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label="Parolni ko'rsatish">
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>

      {error && (
        <p className="ag-error">
          <TriangleAlert /> Parol noto&apos;g&apos;ri
        </p>
      )}

      <button type="submit" className="btn-primary ag-submit" disabled={!value.trim() || checking}>
        {checking ? 'Tekshirilmoqda...' : step === 1 ? 'Keyingi bosqich' : 'Kirish'}
      </button>
    </form>
  );
}
