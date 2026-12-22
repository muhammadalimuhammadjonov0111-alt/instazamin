import { useState, type FormEvent } from 'react';
import { Check, Lightbulb, TriangleAlert, X } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import '../styles/wish.css';

interface WishButtonProps {
  className?: string;
  label?: string;
}

/** "Saytga 1 ta funksiya buyurtma qilish" tugmasi + oynasi. */
export function WishButton({ className = 'btn-outline', label = "G'oya buyurtma qilish" }: WishButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`wish-btn ${className}`} onClick={() => setOpen(true)}>
        <Lightbulb /> {label}
      </button>
      {open && <WishModal onClose={() => setOpen(false)} />}
    </>
  );
}

function WishModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const { showToast } = useToast();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) {
      showToast("G'oyani batafsil yozing", 'error');
      return;
    }
    setBusy(true);
    try {
      await api('/wishes', { method: 'POST', body: { text: text.trim() } });
      setSent(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} className="wish-modal">
      <div className="wish-head">
        <span className="wish-icon">
          <Lightbulb />
        </span>
        <div className="wish-head-text">
          <h3>Saytga G&apos;oya Buyurtma Qilish</h3>
          <p className="muted small">1 ta imkoniyat</p>
        </div>
        <button type="button" className="wish-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      {sent ? (
        <div className="wish-sent">
          <span>
            <Check />
          </span>
          <b>Buyurtma yuborildi!</b>
          <p className="muted small">Admin ko&apos;rib chiqadi va holatini o&apos;zgartiradi.</p>
          <button type="button" className="btn-primary" onClick={onClose}>
            Yopish
          </button>
        </div>
      ) : (
        <form className="wish-form" onSubmit={submit}>
          <div className="wish-rules">
            <TriangleAlert />
            <p>
              Diqqat: Buyurtma faqat ushbu InstaZamin saytiga yangi funksiya yoki dizayn qo&apos;shish
              bo&apos;yicha bo&apos;lishi shart. Faqat 1 marta foydalanishingiz mumkin!
            </p>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={1000}
            placeholder="G'oyangizni batafsil yozing..."
            autoFocus
          />
          <div className="wish-foot">
            <span className="muted small">{text.length}/1000</span>
            <button type="submit" className="btn-primary" disabled={busy || text.trim().length < 10}>
              {busy ? 'Yuborilmoqda...' : 'Adminga yuborish'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
