import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AtSign, Eye, EyeOff, Lock, Mail, User, Zap, Heart, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AuthPhoneMockup } from '../components/AuthPhoneMockup';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import '../styles/auth.css';

/** Google "G" belgisi - o'z ranglarida. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

type Mode = 'login' | 'register';

/** Kirish / ro'yxatdan o'tish sahifasi: chapda telefon maketi, o'ngda forma. */
export default function Auth() {
  const [mode, setMode] = useState<Mode>('login');
  const [loginValue, setLoginValue] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const { login, register, demoLogin, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (user) return <Navigate to="/" replace />;

  const strength = [password.length >= 6, password.length >= 10, /[0-9]|[^\w\s]/.test(password)].filter(
    Boolean
  ).length;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(loginValue.trim(), password);
      else await register(username.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };


  const handleDemo = async () => {
    setError('');
    setDemoBusy(true);
    try {
      await demoLogin();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo hisobga kirishda xatolik');
    } finally {
      setDemoBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setPassword('');
    setShowPassword(false);
  };

  return (
    <div className="auth-screen">
      <section className="auth-visual">
        <div className="auth-grid-dots" />
        <div className="auth-visual-inner">
          <AuthPhoneMockup />
          <div className="auth-visual-caption">
            <span className="auth-chip"><Sparkles /> InstaZamin</span>
            <h2>
              Do&apos;stlaringiz dunyosi
              <br />
              bir joyda.
            </h2>
            <p>Suratlar, stories va suhbatlar - hammasi o&apos;zbekcha.</p>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-brand">
            <h1 className="logo">InstaZamin</h1>
            <p className="auth-sub">Dunyo bilan ulashing, dunyo bilan gaplashing.</p>
          </div>

          <div className="auth-tabs">
            <span className={`auth-tab-pill ${mode}`} />
            <button
              type="button"
              className={`auth-tab${mode === 'login' ? ' active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Kirish
            </button>
            <button
              type="button"
              className={`auth-tab${mode === 'register' ? ' active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Ro&apos;yxatdan o&apos;tish
            </button>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'login' ? (
              <div className="auth-field">
                <span className="auth-field-icon">
                  <AtSign />
                </span>
                <input
                  value={loginValue}
                  onChange={(e) => setLoginValue(e.target.value)}
                  placeholder="Username yoki email"
                  aria-label="Username yoki email"
                  autoComplete="username"
                  required
                />
              </div>
            ) : (
              <>
                <div className="auth-field">
                  <span className="auth-field-icon">
                    <User />
                  </span>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username (masalan: aziz_01)"
                    aria-label="Username"
                    autoComplete="username"
                    minLength={3}
                    maxLength={20}
                    required
                  />
                </div>
                <div className="auth-field">
                  <span className="auth-field-icon">
                    <Mail />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    aria-label="Email"
                    autoComplete="email"
                    required
                  />
                </div>
              </>
            )}

            <div className="auth-field">
              <span className="auth-field-icon">
                <Lock />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Parol' : 'Parol (kamida 6 belgi)'}
                aria-label="Parol"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                className="auth-field-eye"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                title={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>

            {mode === 'register' && password.length > 0 && (
              <div className="auth-strength" data-strength={strength}>
                <span />
                <span />
                <span />
                <em>
                  {strength <= 1 ? 'Zaif parol' : strength === 2 ? "O'rtacha parol" : 'Kuchli parol'}
                </em>
              </div>
            )}

            {mode === 'login' && (
              <div className="auth-row">
                <label className="auth-remember">
                  <input type="checkbox" defaultChecked /> Eslab qolish
                </label>
                <button type="button" className="auth-link" onClick={() => setForgotOpen(true)}>
                  Parolni unutdingizmi?
                </button>
              </div>
            )}

            {error && <p className="error auth-error">{error}</p>}

            <button className="btn-primary auth-submit" type="submit" disabled={busy}>
              {busy ? (
                <span className="auth-spinner" />
              ) : mode === 'login' ? (
                'Kirish'
              ) : (
                "Ro'yxatdan o'tish"
              )}
            </button>
          </form>

          <div className="auth-divider">
            <span>yoki</span>
          </div>

          <button
            type="button"
            className="auth-google"
            onClick={() => showToast('Google OAuth hali sozlanmagan - demo hisobdan foydalaning')}
          >
            <GoogleMark />
            Google orqali kirish
          </button>

          <button type="button" className="auth-demo" onClick={handleDemo} disabled={demoBusy}>
            <span className="auth-demo-icon">
              <Zap />
            </span>
            <span className="auth-demo-text">
              <b>{demoBusy ? 'Demo olam yuklanmoqda...' : 'Demo hisob bilan kirish'}</b>
              <small>Bir bosishda tayyor olam</small>
            </span>
          </button>

          <p className="auth-terms">
            Davom etish orqali siz <a href="#terms">Shartlar</a>, <a href="#privacy">Maxfiylik siyosati</a> va{' '}
            <a href="#cookies">Cookie siyosati</a>ga rozilik bildirasiz.
          </p>
        </div>

        <p className="auth-foot">
          O&apos;zbekistonda, mehr bilan yasalgan <span className="auth-heart"><Heart fill="currentColor" /></span>
        </p>
      </section>

      {forgotOpen && (
        <ForgotPasswordModal
          onClose={() => setForgotOpen(false)}
          onDone={(resetEmail) => {
            setMode('login');
            setLoginValue(resetEmail);
            setPassword('');
          }}
        />
      )}
    </div>
  );
}
