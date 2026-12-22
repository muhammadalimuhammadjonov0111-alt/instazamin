import { useState } from 'react';
import { SmilePlus, X } from 'lucide-react';
import { MOODS, moodOf, useMood } from '../lib/useMood';
import '../styles/mood.css';

interface MoodPickerProps {
  variant?: 'full' | 'badge';
  className?: string;
}

/** Kayfiyat tanlash menyusi (to'liq tugma yoki avatar yonidagi nishon ko'rinishida). */
export function MoodPicker({ variant = 'full', className = '' }: MoodPickerProps) {
  const [mood, setMood] = useMood();
  const [open, setOpen] = useState(false);
  const current = moodOf(mood);

  const trigger =
    variant === 'badge' ? (
      <button type="button" className="mood-badge-btn" onClick={() => setOpen((v) => !v)}>
        {current ? (
          <span className={`mood-badge mood-${current.key}`}>
            <current.Icon /> {current.label}
          </span>
        ) : (
          <span className="mood-badge empty">
            <SmilePlus /> Kayfiyat
          </span>
        )}
      </button>
    ) : (
      <button
        type="button"
        className={`mood-current${current ? ' has' : ''}`}
        onClick={() => setOpen((v) => !v)}
      >
        {current ? <current.Icon /> : <SmilePlus />}
        <span>{current ? current.label : 'Kayfiyat tanlash'}</span>
      </button>
    );

  return (
    <div className={`mood-picker ${className}`}>
      {trigger}
      {open && (
        <>
          <div className="mood-backdrop" onClick={() => setOpen(false)} />
          <div className="mood-menu">
            {MOODS.map(({ key, label, Icon }) => (
              <button
                type="button"
                key={key}
                className={`mood-option${mood === key ? ' active' : ''}`}
                onClick={() => {
                  setMood(key);
                  setOpen(false);
                }}
              >
                <Icon /> {label}
              </button>
            ))}
            {mood && (
              <button
                type="button"
                className="mood-option clear"
                onClick={() => {
                  setMood('');
                  setOpen(false);
                }}
              >
                <X /> Tozalash
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
