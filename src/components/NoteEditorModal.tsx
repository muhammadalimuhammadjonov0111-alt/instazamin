import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { Note } from '../types';
import { Modal } from './Modal';
import '../styles/direct.css';

interface NoteEditorModalProps {
  note: Note | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Eslatma (note) yozish / o'chirish oynasi. */
export function NoteEditorModal({ note, onClose, onSaved }: NoteEditorModalProps) {
  const [text, setText] = useState(note?.text ?? '');
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const save = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api('/notes', { method: 'POST', body: { text } });
      onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!note) return;
    try {
      await api(`/notes/${note.id}`, { method: 'DELETE' });
      onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Eslatma</h3>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={60}
        placeholder="24 soatlik qisqa fikr..."
      />
      <div className="modal-actions">
        {note && (
          <button type="button" className="btn-outline" onClick={remove}>
            O'chirish
          </button>
        )}
        <button type="button" className="btn-outline" onClick={onClose}>
          Bekor qilish
        </button>
        <button type="button" className="btn-primary" disabled={busy || !text.trim()} onClick={save}>
          Saqlash
        </button>
      </div>
    </Modal>
  );
}
