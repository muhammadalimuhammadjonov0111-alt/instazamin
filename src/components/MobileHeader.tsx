import { useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Menu, Send } from 'lucide-react';
import { useRealtime } from '../context/RealtimeContext';
import { useCloudNotifUnread, useCloudUnread } from '../lib/useCloudUnread';
import { MoreMenu } from './MoreMenu';
import { AdminGate } from './AdminGate';
import '../styles/mobile-header.css';

/** Telefon uchun yuqori header: logo + bildirishnoma, xabar va menyu. */
export function MobileHeader() {
  const { unread, notifUnread } = useRealtime();
  const cloudUnread = useCloudUnread();
  const cloudNotifUnread = useCloudNotifUnread();
  const totalUnread = unread + cloudUnread;
  const [moreOpen, setMoreOpen] = useState(false);
  const [adminGateOpen, setAdminGateOpen] = useState(false);
  const navigate = useNavigate();
  const logoClicks = useRef(0);
  const logoTimer = useRef<number | null>(null);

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
    <header className="mobile-header">
      <Link to="/" className="logo mobile-logo" onClick={handleLogoClick} title="InstaZamin">
        InstaZamin
      </Link>
      <div className="mobile-actions">
        <Link to="/activity" className="mh-btn" aria-label="Bildirishnomalar">
          <Heart size={22} strokeWidth={1.8} />
          {(notifUnread > 0 || cloudNotifUnread > 0) && <span className="heartbeat-dot" />}
        </Link>
        <Link to="/direct" className="mh-btn" aria-label="Xabarlar">
          <Send size={22} strokeWidth={1.8} />
          {totalUnread > 0 && <span className="mh-badge">{totalUnread > 9 ? '9+' : totalUnread}</span>}
        </Link>
        <button
          type="button"
          className={`mh-btn${moreOpen ? ' active' : ''}`}
          data-more-trigger
          onClick={() => setMoreOpen((v) => !v)}
          aria-label="Menyu"
          aria-expanded={moreOpen}
        >
          <Menu size={22} strokeWidth={1.8} />
        </button>
      </div>
      {moreOpen && <MoreMenu onClose={() => setMoreOpen(false)} />}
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
    </header>
  );
}
