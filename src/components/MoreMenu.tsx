import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Bookmark, LogOut, Palette, Settings, Shield, SlidersHorizontal, Snowflake, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { THEMES, normalizeTheme } from '../lib/themes';
import { useLang } from '../lib/useLanguage';
import { useStarfield } from '../lib/useStarfield';
import { SnowToggle } from './NewYearSnow';
import { AdminGate } from './AdminGate';
import '../styles/more-menu.css';

interface MoreMenuProps {
  onClose: () => void;
}

/** Chap menyudagi "Yana" tugmasi uchun menyu. */
export function MoreMenu({ onClose }: MoreMenuProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState(() => normalizeTheme(localStorage.getItem('theme')));
  const { t } = useLang();
  const [starOn, toggleStar] = useStarfield();
  const [systemOpen, setSystemOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const verTaps = useRef(0);
  const verTimer = useRef<number | null>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-more-trigger]')) return;
      if (target.closest('.modal-overlay') || target.closest('.system-decoy-overlay') || target.closest('.admin-gate-overlay')) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (adminOpen) setAdminOpen(false);
        else if (systemOpen) setSystemOpen(false);
        else onClose();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose, systemOpen, adminOpen]);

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

  const handleVersionTap = () => {
    verTaps.current += 1;
    if (verTimer.current) window.clearTimeout(verTimer.current);
    if (verTaps.current >= 3) {
      verTaps.current = 0;
      setSystemOpen(false);
      setAdminOpen(true);
      return;
    }
    verTimer.current = window.setTimeout(() => {
      verTaps.current = 0;
    }, 900);
  };

  return createPortal(
    <>
      <div className="more-menu" ref={ref} role="menu">
        <p className="more-title">{t('nav.more','Yana')}</p>

        <Link to="/settings" className="more-item" onClick={onClose} role="menuitem">
          <Settings size={20} />
          <span>{t('nav.settings','Sozlamalar')}</span>
        </Link>

        <Link to="/profile?tab=saved" className="more-item" onClick={onClose} role="menuitem">
          <Bookmark size={20} />
          <span>{t('more.saved','Saqlanganlar')}</span>
        </Link>

        <div className="more-group">
          <div className="more-group-head">
            <SlidersHorizontal size={18} />
            <span>{t('settings.appearance',"Ko'rinish")}</span>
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
            <span>{t('more.snow','Qor yog‘ishi')}</span>
            <SnowToggle />
          </div>

          <button type="button" className="more-item" onClick={toggleStar} role="menuitem">
            <Sparkles size={20} />
            <span>{t('more.starfield','Yulduzli tun')}</span>
            <span className={`theme-pill${starOn ? ' light' : ''}`}>
              <i />
            </span>
          </button>
        </div>

        <button
          type="button"
          className="more-item more-item-system"
          onClick={() => setSystemOpen(true)}
          role="menuitem"
        >
          <Shield size={20} />
          <span>Tizim holati</span>
        </button>

        <div className="more-sep" />

        <button type="button" className="more-item danger" onClick={handleLogout} role="menuitem">
          <LogOut size={20} />
          <span>{t('more.logout','Chiqish')}</span>
        </button>
      </div>

      {systemOpen && (
        <div className="system-decoy-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setSystemOpen(false); }}>
          <div className="system-decoy-modal" role="dialog" aria-modal="true" aria-label="Tizim holati">
            <div className="system-decoy-head">
              <span className="system-decoy-icon"><AlertTriangle size={20} /></span>
              <b>Tizim holati</b>
              <button type="button" className="system-decoy-close" onClick={() => setSystemOpen(false)} aria-label="Yopish">
                <X size={18} />
              </button>
            </div>
            <div className="system-decoy-body">
              <p className="system-decoy-main">⚠️ Texnik profilaktika: Ushbu bo‘lim hozirda vaqtincha ishlamayapti.</p>
              <p className="system-decoy-sub">Yangilanishlar tugagach, bo‘lim avtomatik qayta ishga tushadi.</p>
            </div>
            <div className="system-decoy-foot">
              <span className="system-decoy-status"><span className="dot" /> Tekshiruv jarayonida</span>
              <button type="button" className="system-decoy-ver" onClick={handleVersionTap} aria-label="Versiya">
                v2.7.0
              </button>
            </div>
          </div>
        </div>
      )}

      {adminOpen && (
        <div className="admin-gate-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setAdminOpen(false); }}>
          <div className="admin-gate-modal-wrap">
            <AdminGate
              onUnlock={() => {
                setAdminOpen(false);
                onClose();
                navigate('/admin');
              }}
            />
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
