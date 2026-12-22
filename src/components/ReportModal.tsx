import { useState } from 'react';
import { Flag } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import '../styles/report.css';

const REASONS = ['Spam yoki reklama', 'Haqoratli kontent', "Noto'g'ri ma'lumot", 'Boshqa sabab'];

interface ReportModalProps {
  postId: number;
  onClose: () => void;
}

/** Postni shikoyat qilish oynasi. */
export function ReportModal({ postId, onClose }: ReportModalProps) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const submit = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await api(`/posts/${postId}/report`, { method: 'POST', body: { reason } });
      showToast('Shikoyat yuborildi. Rahmat!');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} className="report-modal">
      <div className="report-head">
        <span className="report-icon">
          <Flag />
        </span>
        <div>
          <h3>Shikoyat qilish</h3>
          <p className="muted small">Nima uchun bu postni shikoyat qilyapsiz?</p>
        </div>
      </div>
      <div className="report-reasons">
        {REASONS.map((r) => (
          <button
            key={r}
            type="button"
            className={`report-reason${reason === r ? ' active' : ''}`}
            onClick={() => setReason(r)}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="modal-actions">
        <button type="button" className="btn-outline" onClick={onClose}>
          Bekor qilish
        </button>
        <button type="button" className="btn-primary" disabled={!reason || busy} onClick={submit}>
          {busy ? 'Yuborilmoqda...' : 'Yuborish'}
        </button>
      </div>
    </Modal>
  );
}
