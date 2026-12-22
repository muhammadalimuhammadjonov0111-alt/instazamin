import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { MediaPicker } from './MediaPicker';
import { Modal } from './Modal';
import '../styles/stories.css';

interface StoryCreatorProps {
  onClose: () => void;
  onCreated: () => void;
}

/** Rasm + matndan story yaratish oynasi. */
export function StoryCreator({ onClose, onCreated }: StoryCreatorProps) {
  const [image, setImage] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const submit = async () => {
    if (!image) return;
    setBusy(true);
    try {
      await api('/stories', { method: 'POST', body: { image, text } });
      showToast('Story joylandi');
      onCreated();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Story qo'shish</h3>
      <MediaPicker allowVideo={false} hint="Rasm tanlang" onChange={(m) => setImage(m[0] ?? null)} />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Matn (ixtiyoriy)"
        maxLength={300}
      />
      <div className="modal-actions">
        <button type="button" className="btn-outline" onClick={onClose}>
          Bekor qilish
        </button>
        <button type="button" className="btn-primary" disabled={!image || busy} onClick={submit}>
          {busy ? 'Joylanmoqda...' : 'Joylash'}
        </button>
      </div>
    </Modal>
  );
}
