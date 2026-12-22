import { useCallback, useEffect, useState } from 'react';
import { Cloud, Coins, Images, RefreshCw, Trash2, TriangleAlert, Users } from 'lucide-react';
import {
  deleteCloudPost,
  fetchCloudPosts,
  fetchProfiles,
  grantCloudCoins,
  type CloudPost,
  type CloudProfile,
} from '../../lib/cloud';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { SkeletonRow } from '../../components/Skeleton';
import '../../styles/admin-common.css';
import '../../styles/admin-cloud.css';

/** Admin: Supabase'dagi foydalanlar va postlarni boshqarish (lokal serversiz). */
export default function CloudPanel() {
  const [profiles, setProfiles] = useState<CloudProfile[]>([]);
  const [posts, setPosts] = useState<CloudPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [profileList, postList] = await Promise.all([fetchProfiles(), fetchCloudPosts()]);
      setProfiles(profileList);
      setPosts(postList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const grant = async (username: string) => {
    const amount = Math.round(Number(amounts[username] || 0));
    if (!amount) {
      showToast('Miqdorni kiriting', 'error');
      return;
    }
    setBusy(`coin-${username}`);
    const ok = await grantCloudCoins(username, amount);
    showToast(ok ? `${amount} ZaminCoin berildi` : 'Xatolik', ok ? 'success' : 'error');
    if (ok) {
      setAmounts((a) => ({ ...a, [username]: '' }));
      load();
    }
    setBusy(null);
  };

  const removePost = async (id: string) => {
    setBusy(`post-${id}`);
    const ok = await deleteCloudPost(id);
    showToast(ok ? "Post o'chirildi" : 'Xatolik', ok ? 'success' : 'error');
    if (ok) setPosts((ps) => ps.filter((p) => p.id !== id));
    setBusy(null);
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Bulut boshqaruvi</h1>
          <p>Supabase&apos;dagi foydalanuvchilar va postlar - Vercel&apos;da ham ishlaydi.</p>
        </div>
        <button type="button" className="admin-refresh" onClick={load}>
          <RefreshCw /> Yangilash
        </button>
      </div>

      {error ? (
        <div className="admin-card admin-error-box">
          <TriangleAlert />
          <b>Texnik nosozlik</b>
          <p className="muted small">{error}</p>
          <button type="button" className="btn-outline" onClick={load}>
            Qayta urinish
          </button>
        </div>
      ) : (
        <>
          <div className="ac-stats">
            <div className="admin-card ac-stat">
              <Users />
              <b>{profiles.length}</b>
              <span>Foydalanuvchi</span>
            </div>
            <div className="admin-card ac-stat">
              <Images />
              <b>{posts.length}</b>
              <span>Post / Reels</span>
            </div>
          </div>

          <section className="admin-card ac-block">
            <h2>
              <Users /> Foydalanuvchilar
            </h2>
            {loading ? (
              <SkeletonRow />
            ) : (
              profiles.map((u) => (
                <div className="ac-row" key={u.username}>
                  <Avatar user={{ username: u.username, avatar: u.avatar_url || '' }} size="sm" />
                  <div className="ac-info">
                    <b>{u.username}</b>
                    <span className="muted small">{u.full_name || 'Ismsiz'}</span>
                  </div>
                  <span className="ac-coins">
                    <Coins /> {(u.zamin_coins || 0).toLocaleString()}
                  </span>
                  <input
                    className="ac-input"
                    type="number"
                    placeholder="Tanga"
                    value={amounts[u.username] || ''}
                    onChange={(e) => setAmounts((a) => ({ ...a, [u.username]: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="ac-btn"
                    disabled={busy === `coin-${u.username}`}
                    onClick={() => grant(u.username)}
                  >
                    Berish
                  </button>
                </div>
              ))
            )}
          </section>

          <section className="admin-card ac-block">
            <h2>
              <Cloud /> Postlar va Reels
            </h2>
            {loading ? (
              <SkeletonRow />
            ) : (
              posts.map((p) => (
                <div className="ac-row" key={p.id}>
                  <span className="ac-thumb">
                    {p.media_url && !p.media_url.startsWith('data:video') ? (
                      <img src={p.media_url} alt="" />
                    ) : (
                      <Cloud />
                    )}
                  </span>
                  <div className="ac-info">
                    <b>{p.username}</b>
                    <span className="muted small">
                      {(p.caption || 'Izohsiz').slice(0, 40)} · {p.likes_count || 0} like
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ac-btn danger"
                    disabled={busy === `post-${p.id}`}
                    onClick={() => removePost(p.id)}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))
            )}
            {!loading && posts.length === 0 && <p className="muted small">Hali post yo&apos;q</p>}
          </section>
        </>
      )}
    </div>
  );
}
