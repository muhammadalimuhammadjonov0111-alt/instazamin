import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { ConnectionsType, User } from '../types';
import { Modal } from './Modal';
import { UserRow } from './UserRow';
import '../styles/profile.css';

interface ConnectionsModalProps {
  userId: number;
  type: ConnectionsType;
  onClose: () => void;
}

/** Kuzatuvchilar / kuzatilayotganlar ro'yxati oynasi. */
export function ConnectionsModal({ userId, type, onClose }: ConnectionsModalProps) {
  const [users, setUsers] = useState<(User & { isFollowing: boolean; isMe: boolean })[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    api<{ users: (User & { isFollowing: boolean; isMe: boolean })[] }>(`/users/${userId}/${type}`)
      .then((data) => setUsers(Array.isArray(data?.users) ? data.users : []))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [userId, type, showToast]);

  return (
    <Modal onClose={onClose}>
      <h3>{type === 'followers' ? 'Kuzatuvchilar' : 'Kuzatilayotganlar'}</h3>
      <div className="connections-list">
        {users.map((u) => (
          <UserRow key={u.id} user={u} showFollow />
        ))}
        {users.length === 0 && <p className="empty">Hali hech kim yo'q</p>}
      </div>
    </Modal>
  );
}
