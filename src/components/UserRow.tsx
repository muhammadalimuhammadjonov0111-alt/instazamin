import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Avatar } from './Avatar';
import type { User } from '../types';
import '../styles/userrow.css';

interface UserRowProps {
  user: User & { isFollowing?: boolean; isMe?: boolean };
  showFollow?: boolean;
}

/** Ro'yxatlarda bitta foydalanuvchi qatori (kuzatish tugmasi bilan). */
export function UserRow({ user, showFollow = false }: UserRowProps) {
  const [following, setFollowing] = useState(Boolean(user.isFollowing));
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const toggleFollow = async () => {
    setBusy(true);
    try {
      const data = await api<{ following: boolean }>(`/users/${user.id}/follow`, { method: 'POST' });
      setFollowing(data.following);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="user-row">
      <Link to={`/profile/${user.username}`}>
        <Avatar user={user} size="md" />
      </Link>
      <Link className="u-info" to={`/profile/${user.username}`}>
        <b>{user.username}</b>
        <span>{user.name || user.bio || 'Yangi foydalanuvchi'}</span>
      </Link>
      {showFollow && !user.isMe && (
        <button type="button" className="btn-outline" disabled={busy} onClick={toggleFollow}>
          {following ? 'Kuzatilgan' : 'Kuzatish'}
        </button>
      )}
    </div>
  );
}
