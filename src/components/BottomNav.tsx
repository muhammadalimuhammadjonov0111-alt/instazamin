import { NavLink } from 'react-router-dom';
import { UserIcon } from './Icon';
import { NavCreate, NavHome, NavReels, NavSearch } from './NavIcons';
import '../styles/layout.css';
import '../styles/bottom-nav.css';

const items = [
  { to: '/', end: true, anim: 'home', render: (active: boolean) => <NavHome active={active} /> },
  { to: '/explore', anim: 'search', render: () => <NavSearch /> },
  { to: '/create', anim: 'create', render: () => <NavCreate /> },
  { to: '/reels', anim: 'reels', render: (active: boolean) => <NavReels active={active} /> },
  { to: '/profile', anim: 'profile', render: () => <UserIcon /> },
];

/** Telefon uchun suzuvchi shisha kapsula ko'rinishidagi navigatsiya. */
export function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map(({ to, end, anim, render }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `icon-${anim}${isActive ? ' active' : ''}`}
          aria-label={anim}
        >
          {({ isActive }) => render(isActive)}
        </NavLink>
      ))}
    </nav>
  );
}
