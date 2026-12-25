import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  CheckCircle2,
  Code2,
  Copy,
  Flag,
  Info,
  Link2,
  MessageSquarePlus,
  MoreHorizontal,
  Send,
  Trash2,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteCloudPost,
  fetchCloudProfile,
  fetchFollowingList,
  sendCloudMessage,
  toggleCloudFollow,
} from '../lib/cloud';
import { supabase } from '../lib/supabase';
import '../styles/post-options-menu.css';

interface PostOptionsMenuProps {
  /** Supabase posts.id (UUID) yoki lokal post id. */
  postId: string;
  /** Post muallifi username. */
  username: string;
  /** Postning to'liq havolasi (Go to post / Copy link / Embed). */
  postUrl: string;
  /** Joriy foydalanuvchi bu postni saqlaganmi. */
  saved: boolean;
  /** Saqlash/bekor qilish (Supabase yoki lokal callback). */
  onToggleSave: () => void;
  /** Post o'chirish (faqat muallif yoki admin uchun ko'rinadi). */
  onDelete?: () => void;
  /** Shikoyat qilish (agar berilmasa — Supabase notifications ga yoziladi). */
  onReport?: () => void;
}

type Panel = 'none' | 'report' | 'share' | 'about';

const REPORT_REASONS = [
  'Spam yoki reklama',
  'Haqorat yoki kiberbulling',
  "Noto'g'ri yoki zararli kontent",
  "Boshqa sabab",
];

/**
 * Postning "3 nuqta (•••)" menyusi: 8 ta funksiya 100% Supabase orqali
 * (follow, favorite, report, share, about) + lokal (copy, embed, go-to-post).
 * Har bir o'zgarish boshqa qurilmadan ham real ko'rinadi.
 */
export function PostOptionsMenu({
  postId,
  username,
  postUrl,
  saved,
  onToggleSave,
  onDelete,
  onReport,
}: PostOptionsMenuProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>('none');
  const [busy, setBusy] = useState(false);
  const [following, setFollowing] = useState(false);
  const [about, setAbout] = useState<{
    full_name: string | null;
    bio: string | null;
    created_at: string;
    followers: number;
    following: number;
  } | null>(null);
  const [shareTarget, setShareTarget] = useState('');
  const [profiles, setProfiles] = useState<string[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Menyu tashqariga bosilsa yopiladi.
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  // Kuzatish holati — menyu ochilganda Supabase'dan o'qiladi.
  useEffect(() => {
    if (!open || !user?.username || user.username === username) return;
    let alive = true;
    fetchFollowingList(user.username)
      .then((list) => {
        if (alive) setFollowing(list.includes(username));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open, user?.username, username]);

  const closeAll = () => {
    setOpen(false);
    setPanel('none');
  };

  /* ---- 2) Obuna bo'lish / bekor qilish (profiles.followers + following) ---- */
  const handleFollow = async () => {
    if (!user?.username || busy) return;
    setBusy(true);
    try {
      const res = await toggleCloudFollow(username, user.username);
      setFollowing(res.following);
      showToast(res.following ? `${username} kuzatilmoqda` : `${username} kuzatishdan chiqarildi`, 'success');
    } catch {
      showToast('Obuna oʻzgarishida xatolik', 'error');
    } finally {
      setBusy(false);
    }
  };

  /* ---- 1) Shikoyat qilish (notifications jadvaliga real yoziladi) ---- */
  const submitReport = async (reason: string) => {
    if (!user?.username || busy) return;
    setBusy(true);
    try {
      if (onReport) onReport();
      else if (supabase) {
        await supabase.from('notifications').insert({
          to_username: 'admin',
          from_username: user.username,
          type: 'report',
          text: `Post #${postId} (@${username}): ${reason}`,
        });
      }
      showToast("Shikoyat yuborildi — ko'rib chiqiladi", 'success');
      closeAll();
    } catch {
      showToast("Shikoyat yuborib bo'lmadi", 'error');
    } finally {
      setBusy(false);
    }
  };

  /* ---- 4) Akkaunt haqida (profiles jadvalidan haqiqiy ma'lumot) ---- */
  const openAbout = async () => {
    setPanel('about');
    setAbout(null);
    try {
      const p = await fetchCloudProfile(username);
      if (!p) return;
      setAbout({
        full_name: p.full_name,
        bio: p.bio,
        created_at: (p as { created_at?: string }).created_at || '',
        followers: Array.isArray(p.followers) ? p.followers.length : 0,
        following: Array.isArray(p.following) ? p.following.length : 0,
      });
    } catch {
      /* jim o'tamiz */
    }
  };

  /* ---- 6) Ulashish: Direct orqali boshqa foydalanuvchiga real xabar ---- */
  const openShare = async () => {
    setPanel('share');
    setShareTarget('');
    if (profiles.length) return;
    try {
      const { data } = await supabase?.from('profiles').select('username').order('username').limit(60) ?? {};
      const list = ((data as { username: string }[]) || [])
        .map((p) => p.username)
        .filter((u) => u && u !== user?.username && u !== username);
      setProfiles(list);
    } catch {
      /* jim o'tamiz */
    }
  };

  const sendDirect = async () => {
    if (!shareTarget || !user?.username || busy) return;
    setBusy(true);
    try {
      await sendCloudMessage({
        sender_username: user.username,
        receiver_username: shareTarget,
        text: `${user.username} sizga post yubordi: ${postUrl}`,
      });
      showToast(`Post ${shareTarget} ga yuborildi`, 'success');
      closeAll();
    } catch {
      showToast("Yuborib bo'lmadi", 'error');
    } finally {
      setBusy(false);
    }
  };

  /* ---- 7) Havolani nusxalash ---- */
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      showToast('Havola nusxalandi ✓', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', postUrl);
    }
    closeAll();
  };

  /* ---- 8) Embed kodini olish ---- */
  const copyEmbed = async () => {
    const code = `<iframe src="${postUrl}" width="400" height="640" frameborder="0" allowtransparency="true" allow="encrypted-media"></iframe>`;
    try {
      await navigator.clipboard.writeText(code);
      showToast('Embed kod nusxalandi ✓', 'success');
    } catch {
      window.prompt('Embed kodini nusxalang:', code);
    }
    closeAll();
  };

  /* ---- 5) Postga o'tish ---- */
  const goToPost = () => {
    closeAll();
    navigate(`/post/${postId}`);
  };

  /* ---- O'chirish (muallif yoki admin) ---- */
  const handleDelete = async () => {
    if (busy) return;
    if (!window.confirm("Postni o'chirishni xohlaysizmi?")) return;
    setBusy(true);
    try {
      if (onDelete) onDelete();
      else await deleteCloudPost(postId);
      showToast("Post o'chirildi", 'success');
      closeAll();
    } catch {
      showToast("O'chirib bo'lmadi", 'error');
    } finally {
      setBusy(false);
    }
  };

  const isOwner = user?.username === username;
  const isAdmin = user?.username === 'admin' || user?.role === 'admin';
  const canDelete = (isOwner || isAdmin) && !onDelete ? true : isOwner || isAdmin;
  const showDelete = isOwner || isAdmin;

  return (
    <div className="pom-wrap" ref={wrapRef}>
      <button
        type="button"
        className="pom-trigger"
        aria-label="Post menyusi"
        onClick={() => {
          setOpen((v) => !v);
          setPanel('none');
        }}
      >
        <MoreHorizontal size={20} strokeWidth={1.8} />
      </button>

      {open &&
        createPortal(
          <>
            <span className="pom-backdrop" onClick={closeAll} />
            <div className="pom-menu" role="menu" aria-label="Post menyusi">
              {panel === 'none' && (
                <>
                  {showDelete && (
                    <button type="button" className="pom-item danger" onClick={handleDelete} disabled={busy}>
                      <Trash2 size={16} strokeWidth={1.8} />
                      Postni o'chirish
                    </button>
                  )}

                  <button type="button" className="pom-item danger" onClick={() => setPanel('report')} disabled={busy}>
                    <Flag size={16} strokeWidth={1.8} />
                    Shikoyat qilish
                  </button>

                  {!isOwner && (
                    <button type="button" className="pom-item danger" onClick={handleFollow} disabled={busy}>
                      {following ? <UserMinus size={16} strokeWidth={1.8} /> : <UserPlus size={16} strokeWidth={1.8} />}
                      {following ? 'Obunani bekor qilish' : "Obuna bo'lish"}
                    </button>
                  )}

                  <button type="button" className="pom-item" onClick={onToggleSave}>
                    <Bookmark size={16} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} />
                    {saved ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
                  </button>

                  <button type="button" className="pom-item" onClick={() => void openAbout()}>
                    <Info size={16} strokeWidth={1.8} />
                    Akkaunt haqida
                  </button>

                  <button type="button" className="pom-item" onClick={goToPost}>
                    <Link2 size={16} strokeWidth={1.8} />
                    Postga o'tish
                  </button>

                  <button type="button" className="pom-item" onClick={() => void openShare()}>
                    <Send size={16} strokeWidth={1.8} />
                    Ulashish...
                  </button>

                  <span className="pom-sep" />

                  <button type="button" className="pom-item" onClick={() => void copyLink()}>
                    <Copy size={16} strokeWidth={1.8} />
                    Havolani nusxalash
                  </button>

                  <button type="button" className="pom-item" onClick={() => void copyEmbed()}>
                    <Code2 size={16} strokeWidth={1.8} />
                    Embed
                  </button>
                </>
              )}

              {panel === 'report' && (
                <div className="pom-panel">
                  <div className="pom-panel-head">
                    <Flag size={15} strokeWidth={1.8} />
                    Shikoyat sababini tanlang
                    <button type="button" onClick={() => setPanel('none')} aria-label="Orqaga">
                      <X size={15} />
                    </button>
                  </div>
                  {REPORT_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className="pom-item danger"
                      disabled={busy}
                      onClick={() => void submitReport(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}

              {panel === 'share' && (
                <div className="pom-panel">
                  <div className="pom-panel-head">
                    <Send size={15} strokeWidth={1.8} />
                    Kimka yuborish
                    <button type="button" onClick={() => setPanel('none')} aria-label="Orqaga">
                      <X size={15} />
                    </button>
                  </div>
                  <input
                    className="pom-search"
                    value={shareTarget}
                    onChange={(e) => setShareTarget(e.target.value)}
                    placeholder="Foydalanuvchi nomi..."
                    list="pom-users"
                    aria-label="Foydalanuvchi"
                  />
                  <datalist id="pom-users">
                    {profiles.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    className="pom-item primary"
                    disabled={!shareTarget.trim() || busy}
                    onClick={() => void sendDirect()}
                  >
                    <MessageSquarePlus size={16} strokeWidth={1.8} />
                    Direct xabar yuborish
                  </button>
                </div>
              )}

              {panel === 'about' && (
                <div className="pom-panel">
                  <div className="pom-panel-head">
                    <Info size={15} strokeWidth={1.8} />
                    @{username}
                    <button type="button" onClick={() => setPanel('none')} aria-label="Orqaga">
                      <X size={15} />
                    </button>
                  </div>
                  {!about ? (
                    <p className="pom-loading">Yuklanmoqda...</p>
                  ) : (
                    <div className="pom-about">
                      <p className="pom-about-name">{about.full_name || username}</p>
                      {about.bio && <p className="pom-about-bio">{about.bio}</p>}
                      <div className="pom-about-stats">
                        <span>
                          <b>{about.followers}</b> kuzatuvchi
                        </span>
                        <span>
                          <b>{about.following}</b> obuna
                        </span>
                      </div>
                      <p className="pom-about-date">
                        <CheckCircle2 size={13} strokeWidth={1.8} />
                        {about.created_at
                          ? `Ro'yxatdan o'tgan sana: ${new Date(about.created_at).toLocaleDateString('ru-RU')}`
                          : "Ro'yxatdan o'tgan sana noma'lum"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}