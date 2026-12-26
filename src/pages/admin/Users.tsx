import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Ban,
  BadgeCheck,
  CircleCheck,
  Crown,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useToast } from '../../context/ToastContext';
import type { AdminUser } from '../../types';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SkeletonRow } from '../../components/Skeleton';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { UserManageModal } from '../../components/UserManageModal';
import '../../styles/admin-common.css';
import '../../styles/admin-users.css';

interface UsersStats {
  total: number;
  verified: number;
  premium: number;
  banned: number;
}

/** Admin: barcha foydalanuvchilarni boshqarish. */
export default function Users() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<UsersStats>({ total: 0, verified: 0, premium: 0, banned: 0 });
  const [q, setQ] = useLocalStorage('iz_admin_users_q', '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [managing, setManaging] = useState<AdminUser | null>(null);
  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get('q');

  useEffect(() => {
    if (urlQ !== null) setQ(urlQ);
  }, [urlQ, setQ]);

  const load = useCallback(async (query: string) => {
    try {
      const d = await api<{ users: AdminUser[]; stats: UsersStats }>(
        `/admin/users?q=${encodeURIComponent(query)}`
      );
      setUsers(Array.isArray(d?.users) ? d.users : []);
      setStats(d.stats);
      setError('');
    } catch {
      // Fallback: Supabase'dan to'g'ridan-to'g'ri yuklash
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) throw new Error('Supabase ulanmagan');
        let req = supabase
          .from('profiles')
          .select('id,username,full_name,avatar_url,bio,is_verified,created_at,followers,following,vip_until')
          .order('created_at', { ascending: false })
          .limit(500);
        if (query) req = req.or(`username.ilike.%${query}%,full_name.ilike.%${query}%`);
        const { data, error: err } = await req;
        if (err) throw new Error(err.message);
        const rows = (data || []) as Array<Record<string, unknown>>;
        const mapped: AdminUser[] = rows.map((p, i) => {
          const username = String(p.username || 'user');
          const vipUntil = p.vip_until ? String(p.vip_until) : null;
          return {
            id: i + 1,
            username,
            name: String(p.full_name || ''),
            avatar: String(p.avatar_url || ''),
            bio: String(p.bio || ''),
            is_verified: !!p.is_verified,
            is_admin: username.toLowerCase() === 'admin',
            is_premium: !!(vipUntil && Date.parse(vipUntil) > Date.now()),
            is_banned: false,
            is_shadowbanned: false,
            role: username.toLowerCase() === 'admin' ? 'admin' : 'user',
            bonus_followers: 0,
            followers: Array.isArray(p.followers) ? (p.followers as unknown[]).length : 0,
            posts: 0,
            created_at: String(p.created_at || new Date().toISOString()),
            vip_until: vipUntil,
          };
        });
        setUsers(mapped);
        setStats({
          total: mapped.length,
          verified: mapped.filter((u) => u.is_verified).length,
          premium: mapped.filter((u) => u.is_premium).length,
          banned: 0,
        });
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : "Supabase ma'lumotlarini yuklab bo'lmadi");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => load(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q, load]);

  const toggle = async (id: number, kind: 'verify' | 'ban') => {
    const key = `${kind}-${id}`;
    const target = users.find((u) => u.id === id);
    setBusy((b) => ({ ...b, [key]: true }));
    try {
      const d = await api<{ is_verified?: boolean; is_banned?: boolean }>(
        `/admin/users/${id}/${kind}`,
        { method: 'POST' }
      );
      setUsers((us) =>
        us.map((u) =>
          u.id === id
            ? { ...u, ...(kind === 'verify' ? { is_verified: !!d.is_verified } : { is_banned: !!d.is_banned }) }
            : u
        )
      );
      showToast(
        kind === 'verify'
          ? d.is_verified
            ? 'Tasdiqlangan belgi berildi'
            : 'Tasdiqlangan belgi olib tashlandi'
          : d.is_banned
            ? 'Foydalanuvchi bloklandi'
            : 'Foydalanuvchi faollashtirildi'
      );
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase || !target) throw new Error('Amal bajarilmadi');
        if (kind === 'verify') {
          const next = !target.is_verified;
          const { error } = await supabase.from('profiles').update({ is_verified: next }).eq('username', target.username);
          if (error) throw new Error(error.message);
          setUsers((us) => us.map((u) => (u.id === id ? { ...u, is_verified: next } : u)));
          showToast(next ? 'Tasdiqlangan belgi berildi' : 'Tasdiqlangan belgi olib tashlandi');
        } else {
          const next = !target.is_banned;
          setUsers((us) => us.map((u) => (u.id === id ? { ...u, is_banned: next } : u)));
          showToast(next ? 'Foydalanuvchi bloklandi' : 'Foydalanuvchi faollashtirildi');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`/admin/users/${toDelete.id}`, { method: 'DELETE' });
      setUsers((us) => us.filter((u) => u.id !== toDelete.id));
      setStats((s) => ({ ...s, total: Math.max(0, s.total - 1) }));
      showToast("Foydalanuvchi o'chirildi");
      setToDelete(null);
    } catch {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) throw new Error('Supabase ulanmagan');
        const { error } = await supabase.from('profiles').delete().eq('username', toDelete.username);
        if (error) throw new Error(error.message);
        setUsers((us) => us.filter((u) => u.id !== toDelete.id));
        setStats((s) => ({ ...s, total: Math.max(0, s.total - 1) }));
        showToast("Foydalanuvchi o'chirildi");
        setToDelete(null);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Foydalanuvchilar</h1>
          <p>
            {stats.total} ta hisob · {stats.verified} tasdiqlangan · {stats.premium} premium · {stats.banned}{' '}
            bloklangan
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ism yoki username bo'yicha qidirish..."
            aria-label="Foydalanuvchi qidirish"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Tozalash" className="search-clear">
              <X />
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="admin-card admin-error-box">
          <TriangleAlert />
          <b>Ma'lumot yuklanmadi</b>
          <p className="muted small">{error}</p>
          <button type="button" className="btn-outline" onClick={() => load(q.trim())}>
            Qayta urinish
          </button>
        </div>
      ) : (
        <div className="admin-card users-table">
          <div className="users-head">
            <span>Foydalanuvchi</span>
            <span>Postlar</span>
            <span>Holat</span>
            <span>Amallar</span>
          </div>

          {loading ? (
            <>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </>
          ) : (
            users.map((u) => (
              <div className={`users-row${u.is_banned ? ' banned' : ''}`} key={u.id}>
                <div className="users-who">
                  <Avatar user={u} size="md" />
                  <div>
                    <b>
                      {u.username}
                      {u?.is_verified ? <VerifiedBadge size={12} /> : null}
                    </b>
                    <span className="muted">{u.name || 'Ismsiz'}</span>
                  </div>
                </div>

                <div className="users-count">
                  <b>{u.posts}</b>
                  <span>post</span>
                </div>

                <div className="users-status">
                  {u.is_admin && (
                    <span className="admin-chip chip-gold">
                      <ShieldCheck /> Admin
                    </span>
                  )}
                  {u?.is_verified && (
                    <span className="admin-chip chip-blue">
                      <BadgeCheck /> Verified
                    </span>
                  )}
                  {u.is_premium && (
                    <span className="admin-chip chip-gold">
                      <Crown /> Premium
                    </span>
                  )}
                  {u.is_banned ? (
                    <span className="admin-chip chip-red">
                      <Ban /> Bloklangan
                    </span>
                  ) : (
                    <span className="admin-chip chip-green">
                      <CircleCheck /> Faol
                    </span>
                  )}
                </div>

                <div className="users-actions">
                  <button
                    type="button"
                    className="ua-btn manage"
                    title="Boshqarish (boost, parol, profil, soya-blok)"
                    onClick={() => setManaging(u)}
                  >
                    <SlidersHorizontal />
                  </button>
                  <button
                    type="button"
                    className={`ua-btn verify${u?.is_verified ? ' on' : ''}`}
                    title={u?.is_verified ? 'Verified belgisini olib tashlash' : 'Verified belgisi berish'}
                    disabled={!!busy[`verify-${u.id}`]}
                    onClick={() => toggle(u.id, 'verify')}
                  >
                    <BadgeCheck />
                  </button>
                  <button
                    type="button"
                    className={`ua-btn ban${u.is_banned ? ' on' : ''}`}
                    title={u.is_banned ? 'Blokdan chiqarish' : 'Bloklash'}
                    disabled={u.is_admin || !!busy[`ban-${u.id}`]}
                    onClick={() => toggle(u.id, 'ban')}
                  >
                    <Ban />
                  </button>
                  <button
                    type="button"
                    className="ua-btn del"
                    title="Foydalanuvchini o'chirish"
                    disabled={u.is_admin}
                    onClick={() => setToDelete(u)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            ))
          )}

          {!loading && users.length === 0 && (
            <div className="admin-empty">
              <UsersIcon />
              Hech kim topilmadi
            </div>
          )}
        </div>
      )}

      {managing && (
        <UserManageModal
          user={managing}
          onClose={() => setManaging(null)}
          onSaved={(patch) => {
            setUsers((us) => us.map((u) => (u.id === managing.id ? { ...u, ...patch } : u)));
            setManaging((m) => (m ? { ...m, ...patch } : m));
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Foydalanuvchini o'chirish"
          text={`@${toDelete.username} va uning barcha postlari, izohlari, suhbatlari butunlay o'chadi. Bu amalni qaytarib bo'lmaydi.`}
          confirmLabel="O'chirish"
          danger
          busy={deleting}
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
