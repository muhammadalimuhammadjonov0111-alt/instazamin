import { useState } from 'react';
import { Coins, Crown, EyeOff, Lock, Pencil, Save, Users } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { AdminUser } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';
import '../styles/user-manage.css';

interface UserManageModalProps {
  user: AdminUser;
  onClose: () => void;
  onSaved: (patch: Partial<AdminUser>) => void;
}

const ROLES: [string, string][] = [
  ['', "Yo'q"],
  ['vip', 'VIP'],
  ['creator', 'Creator'],
  ['moderator', 'Moderator'],
];

/** Admin: bitta foydalanuvchini chuqur boshqarish oynasi. */
export function UserManageModal({ user, onClose, onSaved }: UserManageModalProps) {
  const { showToast } = useToast();
  const [username, setUsername] = useState(user.username);
  const [name, setName] = useState(user.name || '');
  const [bio, setBio] = useState(user.bio || '');
  const [password, setPassword] = useState('');
  const [boost, setBoost] = useState(user.bonus_followers || 0);
  const [role, setRole] = useState(user.role || '');
  const [shadow, setShadow] = useState(!!user.is_shadowbanned);
  const [followers, setFollowers] = useState(user.followers);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [grant, setGrant] = useState('');

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy((b) => ({ ...b, [key]: true }));
    try {
      await fn();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  };

  const saveProfile = () =>
    run('profile', async () => {
      const d = await api<{ user: { username: string; name: string; bio: string } }>(
        `/admin/users/${user.id}/profile`,
        { method: 'PUT', body: { username, name, bio } }
      );
      onSaved(d.user);
      showToast('Profil yangilandi');
    });

  const savePassword = () =>
    run('password', async () => {
      await api(`/admin/users/${user.id}/password`, { method: 'POST', body: { password } });
      setPassword('');
      showToast('Parol yangilandi, sessiyalar yopildi');
    });

  const saveBoost = () =>
    run('boost', async () => {
      const d = await api<{ bonus_followers: number; stats: { followers: number } }>(
        `/admin/users/${user.id}/boost`,
        { method: 'POST', body: { value: boost } }
      );
      setFollowers(d.stats.followers);
      onSaved({ bonus_followers: d.bonus_followers, followers: d.stats.followers });
      showToast('Obunachilar soni yangilandi');
    });

  const saveRole = () =>
    run('role', async () => {
      const d = await api<{ role: string }>(`/admin/users/${user.id}/role`, {
        method: 'POST',
        body: { role },
      });
      onSaved({ role: d.role });
      showToast('Nishon yangilandi');
    });

  const sendCoins = () =>
    run('coins', async () => {
      const amount = Math.round(Number(grant));
      if (!amount || amount <= 0) throw new Error("Miqdor noto'g'ri");
      await api('/admin/coins/grant', { method: 'POST', body: { userId: user.id, amount } });
      setGrant('');
      showToast(`${amount.toLocaleString()} ZaminCoin yuborildi`, 'success');
    });

  const toggleShadow = () =>
    run('shadow', async () => {
      const d = await api<{ is_shadowbanned: boolean }>(`/admin/users/${user.id}/shadowban`, {
        method: 'POST',
      });
      setShadow(d.is_shadowbanned);
      onSaved({ is_shadowbanned: d.is_shadowbanned });
      showToast(d.is_shadowbanned ? 'Soya-blok yoqildi' : "Soya-blok o'chirildi");
    });

  return (
    <Modal onClose={onClose} className="manage-modal">
      <div className="manage-head">
        <Avatar user={user} size="md" />
        <div>
          <h3>@{user.username}</h3>
          <span className="muted small">
            {user.name || 'Ismsiz'} · {followers} obunachi
          </span>
        </div>
      </div>

      <section className="manage-section">
        <h4>
          <Pencil /> Profil ma&apos;lumotlari
        </h4>
        <div className="manage-fields">
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} />
          </label>
          <label>
            Ism
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
        </div>
        <label className="manage-bio">
          Bio
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} rows={2} />
        </label>
        <button type="button" className="btn-primary manage-save" disabled={busy.profile} onClick={saveProfile}>
          <Save /> Saqlash
        </button>
      </section>

      <section className="manage-section">
        <h4>
          <Users /> Obunachilar (boost)
        </h4>
        <p className="muted small">Sun&apos;iy obunachilar qo&apos;shib, obunachilar sonini oshirish.</p>
        <div className="boost-quick">
          <button type="button" onClick={() => setBoost(0)}>
            0
          </button>
          {[10, 50, 100, 500].map((n) => (
            <button type="button" key={n} onClick={() => setBoost((b) => b + n)}>
              +{n}
            </button>
          ))}
        </div>
        <div className="boost-apply">
          <input
            type="number"
            min={0}
            max={1000000}
            value={boost}
            onChange={(e) => setBoost(Math.max(0, Number(e.target.value)))}
          />
          <button type="button" className="btn-primary" disabled={busy.boost} onClick={saveBoost}>
            Qo&apos;llash
          </button>
        </div>
      </section>

      <section className="manage-section">
        <h4>
          <Crown /> Nishon (rol)
        </h4>
        <div className="role-row">
          {ROLES.map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={`role-opt${role === value ? ' active' : ''}`}
              onClick={() => setRole(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-primary manage-save" disabled={busy.role} onClick={saveRole}>
          <Save /> Nishonni saqlash
        </button>
      </section>

      <section className="manage-section">
        <h4>
          <Lock /> Parolni tiklash
        </h4>
        <div className="password-row">
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Yangi parol (kamida 6 belgi)"
            maxLength={100}
          />
          <button
            type="button"
            className="btn-outline"
            disabled={busy.password || password.length < 6}
            onClick={savePassword}
          >
            O&apos;rnatish
          </button>
        </div>
        <p className="muted small">Parol o&apos;zgartirilsa, foydalanuvchining barcha sessiyalari yopiladi.</p>
      </section>

      <section className="manage-section">
        <h4>
          <Coins /> Tanga berish
        </h4>
        <p className="muted small">Admin tangasidan bu foydalanuvchiga sovg&apos;a qiling.</p>
        <div className="password-row">
          <input
            type="number"
            min={1}
            value={grant}
            onChange={(e) => setGrant(e.target.value)}
            placeholder="Miqdor"
          />
          <button type="button" className="btn-outline" disabled={busy.coins || !grant} onClick={sendCoins}>
            Yuborish
          </button>
        </div>
      </section>

      <section className={`manage-section shadow-zone${shadow ? ' on' : ''}`}>
        <h4>
          <EyeOff /> Soya-blok (shadowban)
        </h4>
        <p className="muted small">Yoqilganda postlari Explore bo&apos;limida boshqalarga ko&apos;rinmaydi.</p>
        <button
          type="button"
          className={`btn-outline shadow-btn${shadow ? ' on' : ''}`}
          disabled={busy.shadow || user.is_admin}
          onClick={toggleShadow}
        >
          {shadow ? "Soya-blokni o'chirish" : 'Soya-blok yoqish'}
        </button>
      </section>
    </Modal>
  );
}
