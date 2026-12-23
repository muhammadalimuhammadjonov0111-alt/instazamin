import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { Modal } from '../components/Modal';
import type { Conversation } from '../types';
import { Link as LinkIcon } from 'lucide-react';
import '../styles/share.css';

interface ShareModalProps {
  postId: number;
  onClose: () => void;
}

/** Postni Direct orqali yuborish yoki havolasini nusxalash. */
export function ShareModal({ postId, onClose }: ShareModalProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    api<{ conversations: Conversation[] }>('/conversations')
      .then((data) => setConversations(Array.isArray(data?.conversations) ? data.conversations : []))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [showToast]);

  const send = async (conversationId: number) => {
    try {
      await api(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { sharedPostId: postId },
      });
      showToast('Yuborildi');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const copyLink = async () => {
    const link = `${location.origin}/post/${postId}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast('Havola nusxalandi');
    } catch {
      window.prompt('Havolani nusxalang:', link);
    }
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <h3>Postni ulashish</h3>
      <button type="button" className="btn-outline full-width" onClick={copyLink}>
        <LinkIcon /> Havolani nusxalash
      </button>
      <div className="share-list">
        {conversations.map((c) => (
          <div className="user-row" key={c.id}>
            <Avatar user={c.user} size="md" online={c.online} />
            <div className="u-info">
              <b>{c.user.username}</b>
            </div>
            <button type="button" className="btn-outline" onClick={() => send(c.id)}>
              Yuborish
            </button>
          </div>
        ))}
        {conversations.length === 0 && <p className="empty">Hali suhbat yo'q</p>}
      </div>
    </Modal>
  );
}
