import { useState, type ComponentType } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Coins, Crown, Flame, ShoppingBag, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useLang } from '../lib/useLanguage';
import { useCloudNotifUnread, useCloudUnread } from '../lib/useCloudUnread';
import { useCoins } from '../lib/useCoins';
import { getStreakDay } from '../lib/useDailyBonus';
import { Avatar } from './Avatar';
import { MoreMenu } from './MoreMenu';
import { NavCreate, NavHeart, NavHome, NavMenu, NavMessages, NavReels, NavSearch, type NavIconProps } from './NavIcons';
import { SideSparkle } from './SideIcons';
import { LuckyWheelModal } from './LuckyWheelModal';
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
  { to: '/profile', labelKey: 'nav.profile', avatar: true, anim: 'profile' },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

/** Kompyuter uchun chap yon panel - "God-Tier Glass Navigation". */
export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { unread, notifUnread } = useRealtime();
  const { user } = useAuth();
  const { t } = useLang();
  const balance = useCoins();
  const cloudUnread = useCloudUnread();
  const cloudNotifUnread = useCloudNotifUnread();
  const totalUnread = unread + cloudUnread;
  const streak = getStreakDay();
  const [moreOpen, setMoreOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);

  return (
    <aside className="sidebar">
      <button
        type="button"
        className="sidebar-collapse"
        onClick={onToggle}
        aria-label={collapsed ? 'Kengaytirish' : "Yig'ish"}
      >
        {collapsed ? <ChevronRight /> : <ChevronLeft />}
      </button>

      <Link to="/" className="logo side-logo">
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

      <div className="side-mini">
        <div className="mini-row">
          <span className="mini-coins">
            <Coins /> {user?.is_admin ? 'Maxfiy' : balance.toLocaleString()}
          </span>
          <span className="mini-streak">
            <Flame /> {streak} kun
          </span>
        </div>
        <button type="button" className="mini-wheel" onClick={() => setWheelOpen(true)}>
          <Sparkles /> Omad G&apos;ildiragi
        </button>
      </div>

      <div className="side-more">
        {moreOpen && <MoreMenu onClose={() => setMoreOpen(false)} />}
        <button
          type="button"
          className={`nav-link more-btn${moreOpen ? ' active' : ''}`}
          data-more-trigger
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
        >
          <span className="nav-icon-wrap">
            <NavMenu className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.more')}</span>
        </button>
      </div>

      {wheelOpen && <LuckyWheelModal onClose={() => setWheelOpen(false)} />}
    </aside>
  );
}
