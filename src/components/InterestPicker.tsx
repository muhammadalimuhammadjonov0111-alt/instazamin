import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { INTERESTS, useInterests } from '../lib/useInterests';
import { Modal } from './Modal';
import '../styles/interests.css';

interface InterestPickerProps {
  onClose?: () => void;
  initial?: string[];
}

/** Yangi foydalanuvchi uchun qiziqishlar tanlovi (keyinroq Settings'da o'zgartiriladi). */
export function InterestPicker({ onClose, initial }: InterestPickerProps) {
  const { selected, save } = useInterests();
  const [picked, setPicked] = useState<string[]>(initial ?? selected);

  const toggle = (key: string) =>
    setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));

  const finish = () => {
    save(picked);
    onClose?.();
  };

  return (
    <Modal onClose={finish} className="interest-modal">
      <div className="interest-head">
        <span className="interest-icon">
          <Sparkles />
        </span>
        <div>
          <h3>Nimalar sizga qiziq?</h3>
          <p className="muted small">Tanlovlaringiz asosida sizga mos videolar chiqadi.</p>
        </div>
      </div>

      <div className="interest-grid">
        {INTERESTS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`interest-chip${picked.includes(key) ? ' active' : ''}`}
            onClick={() => toggle(key)}
            aria-pressed={picked.includes(key)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>

      <div className="interest-foot">
        <span className="muted small">{picked.length} ta tanlandi</span>
        <button type="button" className="btn-primary" onClick={finish}>
          Davom etish <ArrowRight />
        </button>
      </div>
    </Modal>
  );
}
