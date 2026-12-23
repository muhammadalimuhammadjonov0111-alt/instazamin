import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CornerDownLeft,
  Database,
  Flag,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import '../../styles/command-palette.css';

interface PaletteUser {
  id: number;
  username: string;
  name: string;
  avatar: string;
  is_verified: boolean;
}
interface PalettePost {
  id: number;
  caption: string;
  kind: string;
  username: string;
  thumb: string | null;
  thumb_type: string | null;
}
interface Section {
  label: string;
  to: string;
  icon: LucideIcon;
  keywords: string;
}

const SECTIONS: Section[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, keywords: 'dashboard boshqaruv statistika' },
  { label: 'Analitika', to: '/admin/analytics', icon: BarChart3, keywords: 'analitika grafik chart tahlil' },
  { label: 'Foydalanuvchilar', to: '/admin/users', icon: Users, keywords: 'users foydalanuvchi odamlar' },
  { label: 'Postlar va Reels', to: '/admin/content', icon: ImageIcon, keywords: 'post reels kontent video' },
  { label: 'Izohlar', to: '/admin/comments', icon: MessageSquare, keywords: 'izoh comment spam' },
  { label: 'Shikoyatlar', to: '/admin/reports', icon: Flag, keywords: 'shikoyat report' },
  { label: 'Murojaatlar', to: '/admin/support', icon: LifeBuoy, keywords: 'support murojaat ticket' },
  { label: "E'lonlar", to: '/admin/announcements', icon: Megaphone, keywords: 'elon announcement xabar' },
  { label: 'Rasmiy post', to: '/admin/sponsor', icon: Send, keywords: 'rasmiy reklama sponsor post story' },
  { label: 'Zaxira', to: '/admin/backup', icon: Database, keywords: 'backup zaxira restore reset' },
];

/** Ctrl+K bilan ochiladigan tezkor qidiruv. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<PaletteUser[]>([]);
  const [posts, setPosts] = useState<PalettePost[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!q.trim()) {
        setUsers([]);
        setPosts([]);
        return;
      }
      api<{ users: PaletteUser[]; posts: PalettePost[] }>(`/admin/search?q=${encodeURIComponent(q.trim())}`)
        .then((d) => {
          setUsers(Array.isArray(d?.users) ? d.users : []);
          setPosts(Array.isArray(d?.posts) ? d.posts : []);
        })
        .catch(() => {});
    }, 200);
    return () => window.clearTimeout(t);
  }, [q]);

  const sections = SECTIONS.filter(
    (s) => !q.trim() || `${s.label} ${s.keywords}`.toLowerCase().includes(q.trim().toLowerCase())
  );
  const go = (to: string) => {
    onClose();
    navigate(to);
  };
  const nothing = q.trim() && sections.length === 0 && users.length === 0 && posts.length === 0;

  return (
    <div
      className="palette-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette">
        <div className="palette-input-row">
          <Search />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Foydalanuvchi, post yoki bo'lim qidirish..."
            aria-label="Global qidiruv"
          />
          <kbd>Esc</kbd>
          <button type="button" onClick={onClose} aria-label="Yopish">
            <X />
          </button>
        </div>

        <div className="palette-body">
          {sections.length > 0 && (
            <>
              <p className="palette-group">Bo&apos;limlar</p>
              {sections.map((s) => (
                <button type="button" className="palette-item" key={s.to} onClick={() => go(s.to)}>
                  <span className="pi-icon">
                    <s.icon />
                  </span>
                  <span>{s.label}</span>
                  <CornerDownLeft className="pi-enter" />
                </button>
              ))}
            </>
          )}

          {users.length > 0 && (
            <>
              <p className="palette-group">Foydalanuvchilar</p>
              {users.map((u) => (
                <button
                  type="button"
                  className="palette-item"
                  key={u.id}
                  onClick={() => go(`/admin/users?q=${encodeURIComponent(u.username)}`)}
                >
                  <Avatar user={u} size="sm" />
                  <span>{u.username}</span>
                  <span className="pi-sub">{u.name}</span>
                </button>
              ))}
            </>
          )}

          {posts.length > 0 && (
            <>
              <p className="palette-group">Postlar</p>
              {posts.map((p) => (
                <button
                  type="button"
                  className="palette-item"
                  key={p.id}
                  onClick={() => go(`/admin/content?q=${encodeURIComponent(p.caption || p.username)}`)}
                >
                  <span className="pi-thumb">
                    {p.thumb && p.thumb_type !== 'video' ? <img src={p.thumb} alt="" /> : <ImageIcon />}
                  </span>
                  <span className="pi-post">
                    {(p.caption || 'Izohsiz').slice(0, 60)}
                    <small className="muted">@{p.username}</small>
                  </span>
                </button>
              ))}
            </>
          )}

          {nothing && <p className="palette-empty">Hech narsa topilmadi</p>}
          {!q.trim() && <p className="palette-hint">Bo&apos;lim, foydalanuvchi yoki post nomini yozing</p>}
        </div>
      </div>
    </div>
  );
}
