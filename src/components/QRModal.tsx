import { Copy, QrCode, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import '../styles/qr-modal.css';

interface QRModalProps {
  url: string;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

/** Havola uchun chiroyli QR-kod oynasi. */
export function QRModal({ url, title = 'QR-kod', subtitle, onClose }: QRModalProps) {
  const { showToast } = useToast();
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(url)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Havola nusxalandi!', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', url);
    }
  };

  return (
    <Modal onClose={onClose} className="qr-modal">
      <div className="qr-head">
        <span className="qr-icon">
          <QrCode />
        </span>
        <div className="qr-head-text">
          <h3>{title}</h3>
          <p className="muted small">{subtitle || 'Kamerani QR-kodga tutashtiring'}</p>
        </div>
        <button type="button" className="qr-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      <div className="qr-frame">
        <img src={qr} alt="QR kod" width={260} height={260} />
      </div>

      <p className="qr-url">{url}</p>

      <button type="button" className="btn-outline qr-copy" onClick={copy}>
        <Copy /> Havolani nusxalash
      </button>
    </Modal>
  );
}
