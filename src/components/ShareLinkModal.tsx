import { useEffect, useState } from 'react';
import { Link2, Send, X } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { Conversation } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';
import '../styles/share-link.css';

interface ShareLinkModalProps {
  link: string;
  title?: string;
  onClose: () => void;
}

/** Havolani Direct orqali do'stlarga yuborish oynasi. */
export function ShareLinkModal({ link, title = 'Havolani ulashish', onClose }: ShareLinkModalProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    api<{ conversations: Conversation[] }>('/conversations')
      .then((d) => setConversations(Array.isArray(d?.conversations) ? d.conversations : []))
      .catch(() => {});
  }, []);

  const sendTo = async (c: Conversation) => {
    setBusy(c.id);
    try {
      await api(`/conversations/${c.id}/messages`, { method: 'POST', body: { text: link } });
      showToast(`@${c.user.username}ga yuborildi`, 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
      setBusy(null);
    }
  };

  return (
    <Modal onClose={onClose} className="share-link-modal">
      <div className="sl-head">
        <h3>{title}</h3>
        <button type="button" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      <div className="sl-link">
        <Link2 />
        <span>{link}</span>
      </div>

      <p className="sl-sub muted small">Kimga yuborish?</p>

      <div className="sl-list">
        {conversations.map((c) => (
          <button
            key={c.id}
            type="button"
            className="sl-user"
            disabled={busy === c.id}
            onClick={() => sendTo(c)}
          >
            <Avatar user={c.user} size="md" online={c.online} />
            <div className="sl-user-info">
              <b>{c.user.username}</b>
              <span className="muted">{c.user.name}</span>
            </div>
            <span className="sl-send">{busy === c.id ? '...' : <Send />}</span>
          </button>
        ))}
        {conversations.length === 0 && <p className="sl-empty muted">Suhbatlar topilmadi</p>}
      </div>
    </Modal>
  );
}
