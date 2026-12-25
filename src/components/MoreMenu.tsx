import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Coins, Crown, EyeOff, LogOut, Palette, Settings, ShoppingBag, Snowflake, Sparkles, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { THEMES, normalizeTheme } from '../lib/themes';
import { useLang } from '../lib/useLanguage';
import { useCoins } from '../lib/useCoins';
import { useStarfield } from '../lib/useStarfield';
import { CoinShop } from './CoinShop';
import { SnowToggle } from './NewYearSnow';
import { AdminMonetization } from './AdminMonetization';
import '../styles/more-menu.css';

interface MoreMenuProps {
  onClose: () => void;
}

/** Chap menyudagi "Yana" tugmasi uchun yuqoriga chiqadigan menyu. */
export function MoreMenu({ onClose }: MoreMenuProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState(() => normalizeTheme(localStorage.getItem('theme')));
  const { t } = useLang();
  const [shopOpen, setShopOpen] = useState(false);
  const [monetizationOpen, setMonetizationOpen] = useState(false);
  const balance = useCoins();
  const [starOn, toggleStar] = useStarfield();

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
        <Settings />
        <span>{t('nav.settings')}</span>
      </Link>

      <div className="more-themes">
        <span className="more-themes-label">
          <Palette /> {t('more.theme')}
        </span>
        <div className="theme-swatches">
          {THEMES.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`theme-swatch${theme === t.key ? ' active' : ''}`}
              title={t.label}
              aria-label={t.label}
              style={{ background: t.swatch }}
              onClick={() => changeTheme(t.key)}
            />
          ))}
        </div>
      </div>

      <div className="more-item more-static">
        <Snowflake />
        <span>Qor yog&apos;ishi</span>
        <SnowToggle />
      </div>

      <button type="button" className="more-item" onClick={() => setShopOpen(true)} role="menuitem">
        <Coins />
        <span>{t('more.zamincoin')}</span>
        {user?.is_admin ? (
          <span className="more-mask">
            <EyeOff /> Maxfiy
          </span>
        ) : (
          <span className="more-balance">{balance.toLocaleString()}</span>
        )}
      </button>

      <button type="button" className="more-item" onClick={toggleStar} role="menuitem">
        <Sparkles />
        <span>{t('more.starfield')}</span>
        <span className={`theme-pill${starOn ? ' light' : ''}`}>
          <i />
        </span>
      </button>

      <Link to="/profile?tab=saved" className="more-item" onClick={onClose} role="menuitem">
        <Bookmark />
        <span>{t('more.saved')}</span>
      </Link>

      <Link to="/market" className="more-item" onClick={onClose} role="menuitem">
        <ShoppingBag />
        <span>Bozor (Market)</span>
      </Link>

      <Link to="/vip" className="more-item" onClick={onClose} role="menuitem">
        <Crown />
        <span>VIP &amp; Verified</span>
        {user?.is_premium && <span className="more-tag">Faol</span>}
      </Link>

      <Link to="/premium" className="more-item" onClick={onClose} role="menuitem">
        <Sparkles />
        <span>{t('more.premium')}</span>
        {user?.is_premium && <span className="more-tag">Faol</span>}
      </Link>

      {user?.username?.toLowerCase() === 'admin' && (
        <button
          type="button"
          className="more-item"
          onClick={() => {
            onClose();
            setMonetizationOpen(true);
          }}
          role="menuitem"
        >
          <Wallet />
          <span>Monetizatsiya Boshqaruvi</span>
        </button>
      )}

      <div className="more-sep" />

      <button type="button" className="more-item danger" onClick={handleLogout} role="menuitem">
        <LogOut />
        <span>{t('more.logout')}</span>
      </button>

      {shopOpen && <CoinShop onClose={() => setShopOpen(false)} />}
      {monetizationOpen && <AdminMonetization onClose={() => setMonetizationOpen(false)} />}
    </div>,
    document.body
  );
}
