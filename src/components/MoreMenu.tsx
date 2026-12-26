import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, LogOut, Palette, Settings, Shield, SlidersHorizontal, Snowflake, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { THEMES, normalizeTheme } from '../lib/themes';
import { useLang } from '../lib/useLanguage';
import { useStarfield } from '../lib/useStarfield';
import { SnowToggle } from './NewYearSnow';
import '../styles/more-menu.css';

interface MoreMenuProps {
  onClose: () => void;
}

/** Chap menyudagi "Yana" tugmasi uchun menyu. */
export function MoreMenu({ onClose }: MoreMenuProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState(() => normalizeTheme(localStorage.getItem('theme')));
  const { t } = useLang();
  const [starOn, toggleStar] = useStarfield();
  const isAdmin = user?.username?.toLowerCase() === 'admin';

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-more-trigger]')) return;
      if (target.closest('.modal-overlay')) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const changeTheme = (key: string) => {
    setTheme(key);
    localStorage.setItem('theme', key);
    document.body.dataset.theme = key;
  };

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate('/auth');
  };

  return createPortal(
    <div className="more-menu" ref={ref} role="menu">
      <p className="more-title">Yana</p>

      <Link to="/settings" className="more-item" onClick={onClose} role="menuitem">
        <Settings size={20} />
        <span>Sozlamalar</span>
      </Link>

      <Link to="/profile?tab=saved" className="more-item" onClick={onClose} role="menuitem">
        <Bookmark size={20} />
        <span>Saqlanganlar</span>
      </Link>

      <div className="more-group">
        <div className="more-group-head">
          <SlidersHorizontal size={18} />
          <span>Ko‘rinish</span>
        </div>

        <div className="more-themes more-themes-compact">
          <span className="more-themes-label">
            <Palette size={16} /> {t('more.theme') || 'Mavzu'}
          </span>
          <div className="theme-swatches">
            {THEMES.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`theme-swatch${theme === item.key ? ' active' : ''}`}
                title={item.label}
                aria-label={item.label}
                style={{ background: item.swatch }}
                onClick={() => changeTheme(item.key)}
              />
            ))}
          </div>
        </div>

        <div className="more-item more-static">
          <Snowflake size={20} />
          <span>Qor yog‘ishi</span>
          <SnowToggle />
        </div>

        <button type="button" className="more-item" onClick={toggleStar} role="menuitem">
          <Sparkles size={20} />
          <span>Yulduzli tun</span>
          <span className={`theme-pill${starOn ? ' light' : ''}`}>
            <i />
          </span>
        </button>
      </div>

      {isAdmin && (
        <Link to="/admin" className="more-item more-item-admin" onClick={onClose} role="menuitem">
          <Shield size={20} />
          <span>Admin Panel</span>
        </Link>
      )}

      <div className="more-sep" />

      <button type="button" className="more-item danger" onClick={handleLogout} role="menuitem">
        <LogOut size={20} />
        <span>Chiqish</span>
      </button>
    </div>,
    document.body
  );
}
