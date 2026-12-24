import { NavLink } from 'react-router-dom';
import { Clapperboard, Home, PlusSquare, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import '../styles/layout.css';
import '../styles/bottom-nav.css';

const items = [
  { to: '/', end: true, anim: 'home', label: 'Bosh sahifa', Icon: Home },
  { to: '/explore', anim: 'search', label: 'Qidiruv', Icon: Search },
  { to: '/create', anim: 'create', label: 'Yaratish', Icon: PlusSquare },
  { to: '/reels', anim: 'reels', label: 'Reels', Icon: Clapperboard },
];

/** Telefon uchun suzuvchi shisha kapsula ko'rinishidagi navigatsiya (2026 Liquid Glass). */
export function BottomNav() {
  const { user } = useAuth();

  return (
    <nav className="bottom-nav">
      {items.map(({ to, end, anim, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `icon-${anim}${isActive ? ' active' : ''}`}
          aria-label={label}
        >
          {({ isActive }) => (
            <>
              <Icon size={22} strokeWidth={1.8} />
              {isActive && <span className="bn-dot" aria-hidden="true" />}
            </>
          )}
        </NavLink>
      ))}
      <NavLink
        to="/profile"
        className={({ isActive }) => `icon-profile${isActive ? ' active' : ''}`}
        aria-label="Profil"
      >
        {({ isActive }) => (
          <>
            <span className="bn-avatar">
              <Avatar user={{ username: user?.username || 'siz', avatar: user?.avatar || '' }} size="sm" />
            </span>
            {isActive && <span className="bn-dot" aria-hidden="true" />}
          </>
        )}
      </NavLink>
    </nav>
  );
}
