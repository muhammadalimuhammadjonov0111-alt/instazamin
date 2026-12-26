import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CreditCard,
  Database,
  Flag,
  Images,
  LayoutDashboard,
  LifeBuoy,
  Lightbulb,
  Cloud,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../../components/Avatar';
import { AppSkeleton } from '../../components/Skeleton';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { CommandPalette } from './CommandPalette';
import { AdminGate } from '../../components/AdminGate';
import { isAdminUnlocked, lockAdmin } from '../../lib/adminGate';
import '../../styles/admin-layout.css';
import '../../styles/admin-hacker.css';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: 'Analitika', icon: BarChart3 },
  { to: '/admin/users', label: 'Foydalanuvchilar', icon: Users },
  { to: '/admin/content', label: 'Postlar va Reels', icon: Images },
  { to: '/admin/comments', label: 'Izohlar', icon: MessageSquare },
  { to: '/admin/reports', label: 'Shikoyatlar', icon: Flag },
  { to: '/admin/support', label: 'Murojaatlar', icon: LifeBuoy },
  { to: '/admin/wishes', label: 'Millioner Buyurtmalari', icon: Lightbulb },
  { to: '/admin/announcements', label: "E'lonlar", icon: Megaphone },
  { to: '/admin/sponsor', label: 'Rasmiy post', icon: Send },
  { to: '/admin/cards', label: "Karta va To'lovlar", icon: CreditCard },
  { to: '/admin/monetization', label: 'Monetizatsiya', icon: Wallet },
  { to: '/admin/backup', label: 'Zaxira', icon: Database },
  { to: '/admin/cloud', label: 'Bulut boshqaruvi', icon: Cloud },
];

/** Admin panelning alohida tuzilmasi: o'z sidebar'i va global qidiruvi bilan. */
export default function AdminLayout() {
  const { user, loading } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(isAdminUnlocked);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    return () => {
      lockAdmin();
    };
  }, []);

  if (loading) return <AppSkeleton />;
  if (!user) return <Navigate to="/auth" replace />;

  if (!unlocked) {
    return (
      <div className="admin-gate-screen">
        <AdminGate onUnlock={() => setUnlocked(true)} />
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-logo">
          InstaZamin <span>Admin</span>
        </Link>

        <button type="button" className="admin-search-trigger" onClick={() => setPaletteOpen(true)}>
          <Search />
          <span>Qidiruv</span>
          <kbd>Ctrl K</kbd>
        </button>

        <nav className="admin-nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-side-bottom">
          <Link to="/" className="admin-back">
            <ArrowLeft /> Saytga qaytish
          </Link>
          <div className="admin-me">
            <Avatar user={user} size="sm" />
            <div>
              <b>
                {user.username}
                {user?.is_verified ? <VerifiedBadge size={12} /> : null}
              </b>
              <span>Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-terminal" aria-hidden="true">
          <span className="term-prompt">root@instazamin</span>:<span className="term-path">~</span> 
          <span className="term-cmd">access --admin --secure</span>
          <span className="term-cursor" />
        </div>
        <Outlet />
      </main>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}
