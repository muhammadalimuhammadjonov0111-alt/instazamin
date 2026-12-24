import { useEffect, useState } from 'react';
import { Search, SquarePen, UserRound, X } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';
import { filterReal } from '../lib/demoUsers';
import { Avatar } from './Avatar';
import { Modal } from './Modal';
import '../styles/new-chat.css';

interface NewChatModalProps {
  onClose: () => void;
  onOpen: (conversationId: number) => void;
}

/** Yangi suhbat boshlash oynasi: odam qidirish va chat ochish. */
export function NewChatModal({ onClose, onOpen }: NewChatModalProps) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const t = window.setTimeout(async () => {
      try {
        const data = q.trim()
          ? await api<{ users: User[] }>(`/search?q=${encodeURIComponent(q.trim())}`)
          : await api<{ users: User[] }>('/suggested');
        setUsers(filterReal(Array.isArray(data?.users) ? data.users : []));
      } catch {
        /* jim */
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const start = async (u: User) => {
    setBusy(u.id);
    try {
      const d = await api<{ conversation: { id: number } }>(`/conversations/with/${u.id}`, {
        method: 'POST',
      });
      onOpen(d.conversation.id);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      setBusy(null);
    }
  };

  return (
    <Modal onClose={onClose} className="new-chat-modal">
      <div className="nc-head">
        <h3>Yangi xabar</h3>
        <button type="button" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </div>

      <div className="nc-search">
        <Search />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Odamlarni qidiring..."
          aria-label="Odamlarni qidirish"
        />
      </div>
      <div className="nc-label">Taklif qilinadi</div>

      <div className="nc-list">
        {(users || []).map((u) => (
          <button type="button" className="nc-user" key={u.id} disabled={busy === u.id} onClick={() => start(u)}>
            <Avatar user={u} size="md" />
            <div className="nc-user-info">
              <b>{u.username}</b>
              <span>{u.name || 'InstaZamin foydalanuvchisi'}</span>
            </div>
            <span className="nc-go">
              {busy === u.id ? (
                '...'
              ) : (
                <>
                  <SquarePen /> Boshlash
                </>
              )}
            </span>
          </button>
        ))}
        {(users || []).length === 0 && (
          <p className="nc-empty">
            <UserRound /> Hech kim topilmadi
          </p>
        )}
      </div>
    </Modal>
  );
}
