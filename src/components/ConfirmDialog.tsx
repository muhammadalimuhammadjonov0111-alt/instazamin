import { TriangleAlert } from 'lucide-react';
import { Modal } from './Modal';
import '../styles/confirm-dialog.css';

interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Muhim amallar uchun tasdiqlash oynasi. */
export function ConfirmDialog({
  title,
  text,
  confirmLabel = 'Tasdiqlash',
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal onClose={onClose} className="confirm-modal">
      <div className="confirm-head">
        <span className={`confirm-icon${danger ? ' danger' : ''}`}>
          <TriangleAlert />
        </span>
        <div>
          <h3>{title}</h3>
          <p className="muted small">{text}</p>
        </div>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn-outline" onClick={onClose}>
          Bekor qilish
        </button>
        <button
          type="button"
          className={danger ? 'btn-danger' : 'btn-primary'}
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? 'Bajarilmoqda...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
