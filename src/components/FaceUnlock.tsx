import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { RefreshCw, ScanFace, ShieldCheck } from 'lucide-react';
import '../styles/face-unlock.css';

type Phase = 'scanning' | 'success' | 'error';

const TICKS = 36;
const SCAN_MS = 1600;

/** Mayin Web Audio signali (muvaffaqiyat yoki xatolik). */
function playTone(kind: 'success' | 'error') {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const notes = kind === 'success' ? [523.25, 783.99] : [220, 164.81];
    const now = ctx.currentTime + 0.02;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.13;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 1400);
  } catch {
    /* brauzer audio ruxsat bermagan bo'lishi mumkin */
  }
}

/**
 * Apple Face ID uslubidagi avtomatik yuklanish ekrani.
 * Tarmoq holatiga qarab yashil (yuz tanildi) yoki qizil (aloqa uzildi) natija beradi.
 */
export function FaceUnlock({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('scanning');
  const [netOk, setNetOk] = useState(() => navigator.onLine);
  const [leaving, setLeaving] = useState(false);
  const runId = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const on = () => setNetOk(true);
    const off = () => setNetOk(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  /** Tarmoqni qisqa HEAD so'rov bilan tekshiradi (sekin bo'lsa - muvaffaqiyatsiz). */
  const probe = async () => {
    if (!navigator.onLine) return false;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2600);
    try {
      await fetch(window.location.href, { method: 'HEAD', cache: 'no-store', signal: ctrl.signal });
      return true;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const scan = useCallback(async () => {
    const id = ++runId.current;
    setPhase('scanning');
    setLeaving(false);
    const [ok] = await Promise.all([probe(), new Promise((r) => setTimeout(r, SCAN_MS))]);
    if (id !== runId.current) return;
    setNetOk(ok);
    if (ok) {
      setPhase('success');
      playTone('success');
      window.setTimeout(() => {
        if (id !== runId.current) return;
        setLeaving(true);
        window.setTimeout(() => doneRef.current(), 500);
      }, 950);
    } else {
      setPhase('error');
      playTone('error');
    }
  }, []);

  useEffect(() => {
    scan();
  }, [scan]);

  return (
    <div className={`face-unlock ${phase}${leaving ? ' leaving' : ''}`}>
      <div className="face-top">
        <span className="face-brand">
          <ShieldCheck /> InstaZamin
        </span>
        <h2>
          {phase === 'scanning' && 'InstaZamin xavfsizlik tizimi: Yuz skanerlanmoqda...'}
          {phase === 'success' && 'Yuz tanildi - Xush kelibsiz!'}
          {phase === 'error' && "Aloqa uzildi - Yuzni aniqlab bo'lmadi"}
        </h2>
        <p className="face-sub">
          {phase === 'scanning'
            ? 'Tizim avtomatik ishga tushdi, iltimos kuting'
            : phase === 'success'
              ? 'Asosiy sahifa ochilmoqda...'
              : "Internet aloqasini tekshiring va qayta urinib ko'ring"}
        </p>
      </div>

      <div className="face-scanner">
        <svg className="face-ring" viewBox="0 0 240 240" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => {
            const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
            const outer = 112;
            const inner = 100;
            return (
              <line
                key={i}
                x1={120 + Math.cos(a) * outer}
                y1={120 + Math.sin(a) * outer}
                x2={120 + Math.cos(a) * inner}
                y2={120 + Math.sin(a) * inner}
                className="face-tick"
                style={{ '--i': i } as CSSProperties}
              />
            );
          })}
        </svg>

        <div className="face-core">
          {phase === 'scanning' ? (
            <ScanFace className="face-icon" />
          ) : (
            <svg className="face-mark" viewBox="0 0 52 52" aria-hidden="true">
              {phase === 'success' ? (
                <path d="M14 27l8 8 16-18" />
              ) : (
                <path d="M17 17l18 18M35 17L17 35" />
              )}
            </svg>
          )}
        </div>

        {phase === 'scanning' && <span className="face-laser" />}
      </div>

      {phase === 'error' && (
        <button type="button" className="face-retry" onClick={scan}>
          <RefreshCw /> Qayta urinish
        </button>
      )}

      <div className="face-network">
        <span className={`net-dot${netOk ? '' : ' bad'}`} />
        {netOk ? 'Tarmoq: Barqaror' : 'Oflayn rejim'}
      </div>
    </div>
  );
}
