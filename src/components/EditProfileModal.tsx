import { useRef, useState, type FormEvent } from 'react';
import { Camera, Eye, EyeOff, Lock, Save, Upload, UserRound, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { avatarDataUrl } from '../lib/media';
import { saveCloudProfile, updatePostsAvatar, uploadMedia } from '../lib/cloud';
import { getCoins } from '../lib/useCoins';
import { loadProfileLinks, migrateProfileLinks, saveProfileLinks } from '../lib/profileLinks';
import type { User } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';
import '../styles/edit-profile.css';

interface EditProfileModalProps {
  user: User;
  onClose: () => void;
  onSaved: (user: User) => void;
}

type Tab = 'profile' | 'password';

/** Profil ma'lumotlari va parolni tahrirlash oynasi. */
export function EditProfileModal({ user, onClose, onSaved }: EditProfileModalProps) {
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('profile');

  const [username, setUsername] = useState(user.username);
  const [name, setName] = useState(user.name ?? '');
  const [website, setWebsite] = useState(user.website ?? loadProfileLinks(user.username).website ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  // Raqamli vizitka: Telegram, sayt/YouTube va telefon.
  const [telegram, setTelegram] = useState(loadProfileLinks(user.username).telegram ?? '');
  const [phone, setPhone] = useState(loadProfileLinks(user.username).phone ?? '');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const preview = avatar ?? user.avatar;

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = await avatarDataUrl(file);
      setAvatar(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rasm yuklanmadi');
    }
  };

  const save = async () => {
    if (username.trim().length < 3) {
      showToast("Username kamida 3 belgi bo'lsin", 'error');
      return;
    }
    setBusy(true);
    const oldUsername = user.username;
    const nextUsername = username.trim();
    const nextName = name.trim();
    const nextWebsite = website.trim();
    // Raqamli vizitka (Telegram / sayt / telefon) — lokal keshda, xatoliksiz saqlanadi.
    migrateProfileLinks(oldUsername, nextUsername);
    saveProfileLinks(nextUsername, { telegram, website: nextWebsite, phone });
    // Avatar bo'lsa Storage'ga yuklashga urinamiz, bo'lmasa siqilgan dataURL qoladi.
    const nextAvatar = avatar ? ((await uploadMedia(avatar, 'avatars')) ?? avatar) : user.avatar;

    // 1) Supabase - asosiy saqlash
    const cloudSaved = await saveCloudProfile(
      {
        username: nextUsername,
        full_name: nextName,
        avatar_url: nextAvatar,
        bio,
        zamin_coins: getCoins(),
      },
      oldUsername
    ).catch((err) => {
      console.error('Supabase profil xatosi:', err);
      return false;
    });

    // Postlardagi avatarni ham yangilaymiz
    await updatePostsAvatar(nextUsername, nextAvatar).catch(() => {});

    // 2) Lokal backend bo'lsa, uni ham sinxronlaymiz (jim)
    let savedUser: User = {
      ...user,
      username: nextUsername,
      name: nextName,
      website: nextWebsite,
      bio,
      avatar: nextAvatar,
    };
    try {
      const body: Record<string, string> = {
        username: nextUsername,
        name: nextName,
        website: nextWebsite,
        bio,
      };
      if (avatar) body.avatar = avatar;
      const data = await api<{ user: User }>('/me', { method: 'PUT', body });
      savedUser = data.user;
    } catch (err) {
      console.error('Lokal profil saqlash xatosi:', err);
    }

    setUser(savedUser);
    onSaved(savedUser);
    showToast(
      cloudSaved ? 'Profil muvaffaqiyatli saqlandi!' : 'Profil yangilandi!',
      'success'
    );
    onClose();
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!currentPassword || !nextPassword || !confirmPassword) {
      setPwError("Barcha maydonlarni to'ldiring");
      return;
    }
    if (nextPassword.length < 6) {
      setPwError("Yangi parol kamida 6 belgi bo'lsin");
      return;
    }
    if (nextPassword !== confirmPassword) {
      setPwError('Yangi parollar mos kelmadi');
      return;
    }
    setPwBusy(true);
    try {
      await api('/me/password', {
        method: 'PUT',
        body: { current: currentPassword, next: nextPassword },
      });
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
      showToast('Parol muvaffaqiyatli yangilandi!', 'success');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} className="edit-profile-modal">
      <header className="ep-head">
        <h3>Profilni tahrirlash</h3>
        <button type="button" className="ep-close" onClick={onClose} aria-label="Yopish">
          <X />
        </button>
      </header>

      <div className="ep-tabs">
        <button
          type="button"
          className={`ep-tab${tab === 'profile' ? ' active' : ''}`}
          onClick={() => setTab('profile')}
        >
          <UserRound /> Profil
        </button>
        <button
          type="button"
          className={`ep-tab${tab === 'password' ? ' active' : ''}`}
          onClick={() => setTab('password')}
        >
          <Lock /> Parol
        </button>
      </div>

      {tab === 'profile' ? (
        <>
          <div className="ep-body">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                pickAvatar(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <div className="ep-avatar-row">
              <div className="ep-avatar">
                <Avatar user={{ username: username || user.username, avatar: preview }} size="xl" />
                <button
                  type="button"
                  className="ep-camera"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Rasmni o'zgartirish"
                >
                  <Camera />
                </button>
              </div>
              <div className="ep-avatar-info">
                <b>{username || user.username}</b>
                <span className="muted small">Kvadrat rasm avatar sifatida eng yaxshi ko&apos;rinadi.</span>
                <button type="button" className="ep-upload" onClick={() => fileRef.current?.click()}>
                  <Upload /> Rasmni o&apos;zgartirish
                </button>
              </div>
            </div>

            <label className="ep-field">
              <span>Username</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} />
            </label>
            <label className="ep-field">
              <span>To&apos;liq ism</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
            </label>
            <label className="ep-field">
              <span>YouTube / Sayt havolasi</span>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://youtube.com/... yoki https://..."
                maxLength={120}
              />
            </label>
            <label className="ep-field">
              <span>Telegram username</span>
              <input
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="@username yoki https://t.me/..."
                maxLength={80}
              />
            </label>
            <label className="ep-field">
              <span>Telefon raqam</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                maxLength={24}
                inputMode="tel"
              />
            </label>
            <label className="ep-field">
              <span>Bio (O&apos;zingiz haqingizda)</span>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} rows={3} />
            </label>
          </div>

          <footer className="ep-foot">
            <button type="button" className="btn-outline" onClick={onClose}>
              Bekor qilish
            </button>
            <button type="button" className="btn-primary" disabled={busy} onClick={save}>
              <Save /> {busy ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </footer>
        </>
      ) : (
        <form className="ep-pw-form" onSubmit={savePassword}>
          <div className="ep-body">
            <label className="ep-field">
              <span>Joriy parol</span>
              <div className="ep-pw-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            </label>
            <label className="ep-field">
              <span>Yangi parol</span>
              <div className="ep-pw-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={nextPassword}
                  onChange={(e) => setNextPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="ep-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            <label className="ep-field">
              <span>Parolni tasdiqlash</span>
              <div className="ep-pw-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            </label>
            {pwError && <p className="ep-error">{pwError}</p>}
            <p className="muted small">Parol kamida 6 belgidan iborat bo&apos;lsin.</p>
          </div>

          <footer className="ep-foot">
            <button type="button" className="btn-outline" onClick={onClose}>
              Bekor qilish
            </button>
            <button type="submit" className="btn-primary" disabled={pwBusy}>
              <Lock /> {pwBusy ? 'Yangilanmoqda...' : 'Parolni yangilash'}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
