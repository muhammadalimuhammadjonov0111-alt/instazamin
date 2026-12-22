import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Cloud, MessageCircle, Search, X, Play } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { Post, User } from '../types';
import { PostModal } from '../components/PostModal';
import { MediaThumb } from '../components/MediaThumb';
import { UserRow } from '../components/UserRow';
import { matchesInterests } from '../lib/useInterests';
import { fetchProfiles, type CloudProfile } from '../lib/cloud';
import { useLang } from '../lib/useLanguage';
import { Avatar } from '../components/Avatar';
import '../styles/explore.css';

const RECENT_KEY = 'instazamin_recent';

/** Qidiruv va Explore galereyasi. */
export default function Explore() {
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [results, setResults] = useState<User[] | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [suggested, setSuggested] = useState<User[]>([]);
  const [selected, setSelected] = useState<Post | null>(null);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { t } = useLang();
  const [cloudProfiles, setCloudProfiles] = useState<CloudProfile[]>([]);

  useEffect(() => {
    fetchProfiles()
      .then(setCloudProfiles)
      .catch(() => {});
  }, []);

  useEffect(() => {
    api<{ posts: Post[] }>('/explore')
      .then((d) =>
        setPosts(
          [...d.posts].sort(
            (a, b) =>
              Number(matchesInterests(`${b.caption} ${b.location}`)) -
              Number(matchesInterests(`${a.caption} ${a.location}`))
          )
        )
      )
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
    api<{ users: User[] }>('/suggested')
      .then((d) => setSuggested(d.users))
      .catch(() => {});
  }, [showToast]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await api<{ users: User[] }>(`/search?q=${encodeURIComponent(q)}`);
        setResults(data.users);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, showToast]);

  const saveRecent = (q: string) => {
    if (!q) return;
    const list = [q, ...recent.filter((r) => r !== q)].slice(0, 6);
    setRecent(list);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  };

  const removeRecent = (q: string) => {
    const list = recent.filter((r) => r !== q);
    setRecent(list);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  };

  const clearRecent = () => {
    setRecent([]);
    localStorage.removeItem(RECENT_KEY);
  };

  const openUser = () => {
    saveRecent(query.trim());
    setDrawerOpen(false);
  };

  return (
    <>
      <h2 className="page-title">Qidiruv</h2>

      <div className="explore-search-bar">
        <div className="search-inline">
          <Search />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Tozalash">
              <X />
            </button>
          )}
        </div>
      </div>

      {!query && recent.length > 0 && (
        <div className="recent-searches">
          {recent.map((r) => (
            <button type="button" className="chip" key={r} onClick={() => setQuery(r)}>
              <Clock /> {r}
            </button>
          ))}
          <button type="button" className="chip clear-history" onClick={clearRecent}>
            Tozalash
          </button>
        </div>
      )}

      {results !== null && (
        <div className="card search-results" onClickCapture={() => query.trim() && saveRecent(query.trim())}>
          {results.length > 0 ? (
            results.map((u) => <UserRow key={u.id} user={u} />)
          ) : (
            <p className="empty">Hech kim topilmadi</p>
          )}
        </div>
      )}

      {suggested.length > 0 && (
        <>
          <h3 className="section-title">Tavsiya qilinadi</h3>
          <div className="card">
            {suggested.map((u) => (
              <UserRow key={u.id} user={u} showFollow />
            ))}
          </div>
        </>
      )}

      {posts.length > 0 && (
        <>
          <h3 className="section-title">Mashhur postlar</h3>
          <div className="grid">
            {posts.map((p) => (
              <button type="button" className="thumb" key={p.id} onClick={() => setSelected(p)} title={p.caption}>
                <MediaThumb media={p.media[0]} />
                {p.media[0]?.type === 'video' && (
                  <span className="video-mark">
                    <Play />
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {selected && <PostModal post={selected} onClose={() => setSelected(null)} />}

      {/* Chapdan surilib chiqadigan qidiruv paneli */}
      <div
        className={`search-drawer-overlay${drawerOpen ? ' open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      >
        <aside className="search-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="search-drawer-head">
            <h3>Qidiruv</h3>
            <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Yopish">
              <X />
            </button>
          </div>

          <div className="search-drawer-field">
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Odamlarni qidiring..."
              autoFocus
              autoComplete="off"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Tozalash">
                <X />
              </button>
            )}
          </div>

          <div className="search-drawer-body">
            {!query && recent.length > 0 && (
              <>
                <div className="search-drawer-sub">
                  <b>Oxirgi qidiruvlar</b>
                  <button type="button" onClick={clearRecent}>
                    Tozalash
                  </button>
                </div>
                {recent.map((r) => (
                  <div className="recent-item" key={r}>
                    <button type="button" className="recent-item-main" onClick={() => setQuery(r)}>
                      <Clock />
                      <span>{r}</span>
                    </button>
                    <button type="button" className="recent-item-x" onClick={() => removeRecent(r)} aria-label="O'chirish">
                      <X />
                    </button>
                  </div>
                ))}
              </>
            )}

            {!query && recent.length === 0 && <p className="empty">Qidiruv tarixi bo&apos;sh</p>}

            {query && results !== null && (
              <div className="search-drawer-results" onClickCapture={openUser}>
                {results.length > 0 ? (
                  results.map((u) => <UserRow key={u.id} user={u} />)
                ) : (
                  <p className="empty">Hech kim topilmadi</p>
                )}
              </div>
            )}

            {query &&
              (() => {
                const needle = query.trim().toLowerCase();
                const cloudMatches = cloudProfiles.filter(
                  (p) =>
                    p.username.toLowerCase().includes(needle) ||
                    (p.full_name || '').toLowerCase().includes(needle)
                );
                if (!cloudMatches.length) return null;
                return (
                  <div className="cloud-search">
                    <p className="palette-group">
                      <Cloud /> Bulutdagi foydalanuvchilar
                    </p>
                    {cloudMatches.map((p) => (
                      <button
                        key={p.username}
                        type="button"
                        className="cloud-search-row"
                        onClick={() => {
                          setDrawerOpen(false);
                          navigate(`/direct?cloud=${encodeURIComponent(p.username)}`);
                        }}
                      >
                        <Avatar user={{ username: p.username, avatar: p.avatar_url || '' }} size="sm" />
                        <span className="csr-info">
                          <b>{p.username}</b>
                          <small>{p.full_name || 'InstaZamin foydalanuvchisi'}</small>
                        </span>
                        <MessageCircle />
                      </button>
                    ))}
                  </div>
                );
              })()}

            {!query && suggested.length > 0 && (
              <>
                <div className="search-drawer-sub">
                  <b>Tavsiya etiladi</b>
                </div>
                {suggested.map((u) => (
                  <UserRow key={u.id} user={u} showFollow />
                ))}
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
