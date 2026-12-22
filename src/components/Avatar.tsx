import { useEffect, useState } from 'react';
import '../styles/avatar.css';
import type { User } from '../types';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  user: Pick<User, 'username' | 'avatar'> & { is_premium?: boolean };
  size?: AvatarSize;
  online?: boolean;
}

function hueFor(username: string): number {
  let hue = 0;
  for (const ch of username) hue = (hue + ch.charCodeAt(0)) % 360;
  return hue;
}

/** Foydalanuvchi avatari. Rasm bo'lmasa, ismning birinchi harfi bilan rangli doira. */
export function Avatar({ user, size = 'sm', online = false }: AvatarProps) {
  const cls = `avatar avatar-${size}`;
  const [failed, setFailed] = useState(false);

  // Avatar manzili o'zgarsa, qaytadan urinib ko'ramiz.
  useEffect(() => setFailed(false), [user.avatar]);

  return (
    <span className={`avatar-wrap${user.is_premium ? ' premium' : ''}`}>
      {user.avatar && !failed ? (
        <img
          className={cls}
          src={user.avatar}
          alt={user.username}
          draggable={false}
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className={`${cls} avatar-letter`}
          style={{ background: `hsl(${hueFor(user.username)} 55% 34%)` }}
        >
          {user.username.charAt(0).toUpperCase()}
        </span>
      )}
      {online && <span className="online-dot" />}
    </span>
  );
}
