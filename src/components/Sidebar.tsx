import { useEffect, useRef, useState, type ComponentType, type MouseEvent as ReactMouseEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Crown, GripVertical, Settings, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useLang } from '../lib/useLanguage';
import { useCloudNotifUnread, useCloudUnread } from '../lib/useCloudUnread';
import { Avatar } from './Avatar';
import { MoreMenu } from './MoreMenu';
import { AdminGate } from './AdminGate';
import { NavCreate, NavHeart, NavHome, NavMenu, NavMessages, NavReels, NavSearch, type NavIconProps } from './NavIcons';
import { SideSparkle } from './SideIcons';
import '../styles/layout.css';
import '../styles/sidebar.css';

interface NavItem {
  to: string;
  labelKey: string;
  icon?: ComponentType<NavIconProps>;
  avatar?: boolean;
  end?: boolean;
  badge?: boolean;
  anim: string;
}

const navItems: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: NavHome, end: true, anim: 'home' },
  { to: '/explore', labelKey: 'nav.search', icon: NavSearch, anim: 'search' },
  { to: '/create', labelKey: 'nav.create', icon: NavCreate, anim: 'create' },
  { to: '/reels', labelKey: 'nav.reels', icon: NavReels, anim: 'reels' },
  { to: '/direct', labelKey: 'nav.messages', icon: NavMessages, badge: true, anim: 'direct' },
  { to: '/activity', labelKey: 'nav.activity', icon: NavHeart, anim: 'activity' },
  { to: '/market', labelKey: 'nav.market', icon: ShoppingBag, anim: 'market' },
  { to: '/vip', labelKey: 'nav.vip', icon: Crown, anim: 'vip' },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, anim: 'settings' },
  { to: '/profile', labelKey: 'nav.profile', avatar: true, anim: 'profile' },
];

interface SidebarProps {
  width: number;
  onWidthChange: (width: number) => void;
}

const MIN_W = 76;
const MAX_W = 250;

/** Kompyuter uchun chap yon panel — kengligi sichqoncha bilan sozlanadi. */
export function Sidebar({ width, onWidthChange }: SidebarProps) {
  const { unread, notifUnread } = useRealtime();
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const cloudUnread = useCloudUnread();
  const cloudNotifUnread = useCloudNotifUnread();
  const totalUnread = unread + cloudUnread;
  const [moreOpen, setMoreOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [adminGateOpen, setAdminGateOpen] = useState(false);
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);
  const logoClicks = useRef(0);
  const logoTimer = useRef<number | null>(null);

  const collapsed = width <= 100;

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const next = Math.min(MAX_W, Math.max(MIN_W, dragRef.current.startW + (e.clientX - dragRef.current.startX)));
      onWidthChange(next);
    };
    const onUp = () => {
      setDragging(false);
      dragRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'ew-resize';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [dragging, onWidthChange]);

  const startDrag = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startW: width };
    setDragging(true);
  };

  const handleLogoClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    logoClicks.current += 1;
    if (logoTimer.current) window.clearTimeout(logoTimer.current);
    if (logoClicks.current >= 5) {
      e.preventDefault();
      logoClicks.current = 0;
      setAdminGateOpen(true);
      return;
    }
    logoTimer.current = window.setTimeout(() => {
      logoClicks.current = 0;
    }, 1200);
  };

  return (
    <aside className={`sidebar${dragging ? ' resizing' : ''}`}>
      <Link to="/" className="logo side-logo" onClick={handleLogoClick} title="InstaZamin">
        <img src="/mock/logo.jpg" alt="" className="side-logo-img" />
        <span className="side-logo-text">InstaZamin</span>
        <SideSparkle className="side-logo-star" />
        <svg className="santa-hat" viewBox="0 0 40 32" aria-hidden="true">
          <path d="M5 26C9 9 27 2 35 11l1 14z" fill="#dc2743" />
          <rect x="3" y="24" width="35" height="7" rx="3.5" fill="#fff" />
          <circle cx="36" cy="10" r="5" fill="#fff" />
        </svg>
      </Link>

      <div className="side-network">
        <span className="side-net-dot" />
        <span>UZB Network • 1,420 Online</span>
      </div>

      <nav className="side-nav">
        {navItems.map(({ to, labelKey, icon: Icon, avatar, end, badge, anim }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-link icon-${anim}${isActive ? ' active' : ''}`}
            title={collapsed ? t(labelKey) : undefined}
          >
            {({ isActive }) => (
              <>
                <span className="nav-icon-wrap">
                  {avatar ? (
                    <span className="nav-avatar">
                      <Avatar user={user ?? { username: 'me', avatar: '' }} size="sm" />
                    </span>
                  ) : (
                    Icon && <Icon className={`nav-icon nav-icon-${anim}`} active={isActive} />
                  )}
                  {to === '/activity' && (
                    <span className={`nav-live-dot${notifUnread > 0 || cloudNotifUnread > 0 ? ' hot' : ''}`} />
                  )}
                </span>
                <span className="nav-label">{t(labelKey)}</span>
                {badge && totalUnread > 0 && <span className="badge">{totalUnread > 99 ? '99+' : totalUnread}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="side-more">
        {moreOpen && <MoreMenu onClose={() => setMoreOpen(false)} />}
        <button
          type="button"
          className={`nav-link more-btn${moreOpen ? ' active' : ''}`}
          data-more-trigger
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          title={collapsed ? t('nav.more') : undefined}
        >
          <span className="nav-icon-wrap">
            <NavMenu className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.more')}</span>
        </button>
      </div>

      <button
        type="button"
        className={`sidebar-resize-handle${dragging ? ' active' : ''}`}
        aria-label="Yon menyu kengligini sozlash"
        title="Kenglikni sozlash"
        onMouseDown={startDrag}
      >
        <span className="sidebar-resize-line" />
        <span className="sidebar-resize-grip">
          <GripVertical size={14} />
        </span>
      </button>

      {adminGateOpen && (
        <div className="admin-gate-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setAdminGateOpen(false); }}>
          <div className="admin-gate-modal-wrap">
            <AdminGate
              onUnlock={() => {
                setAdminGateOpen(false);
                navigate('/admin');
              }}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
