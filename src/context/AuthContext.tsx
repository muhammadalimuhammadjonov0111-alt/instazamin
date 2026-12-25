import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import { supabase } from '../lib/supabase';
import {
  fetchCloudProfile,
  upsertProfile,
  hashPassword,
  ADMIN_PASSWORD,
  type CloudProfile,
} from '../lib/cloud';
import { getCoins } from '../lib/useCoins';
import { lockAdmin } from '../lib/adminGate';
import { subscribePushNotifications } from '../lib/pushNotifications';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROFILE_KEY = 'instazamin_profile';

function readProfile(): User | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null') as (User & Record<string, unknown>) | null;
    const profile = parsed
      ? ({
          ...parsed,
          followers: Array.isArray(parsed.followers) ? parsed.followers : [],
          following: Array.isArray(parsed.following) ? parsed.following : [],
          badges: Array.isArray(parsed.badges) ? parsed.badges : [],
          likedPosts: Array.isArray(parsed.likedPosts) ? parsed.likedPosts : [],
          savedPosts: Array.isArray(parsed.savedPosts) ? parsed.savedPosts : [],
        } as User)
      : null;
    // Keshda eski ma'lumot bo'lsa ham admin huquqi saqlanadi.
    if (profile && profile.username?.toLowerCase() === 'admin') {
      profile.is_admin = true;
      profile.is_verified = true;
    }
    return profile;
  } catch {
    return null;
  }
}
function saveProfile(user: User | null) {
  try {
    if (user) localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
    else localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* xotira to'lgan bo'lishi mumkin */
  }
}

/** Username'dan barqaror id (lokal idlar bilan to'qnashmasin - manfiy). */
function idFromUsername(username: string): number {
  let hash = 0;
  for (const ch of username) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return -(hash % 1000000000) - 1;
}

/** Supabase profiles qatorini ilova User tipiga aylantiradi. */
function profileToUser(profile: CloudProfile): User {
  const isAdmin = profile.username.toLowerCase() === 'admin';
  const vipUntil = profile.vip_until || null;
  const vipActive = Boolean(vipUntil && Date.parse(vipUntil) > Date.now());
  return {
    id: idFromUsername(profile.username),
    username: profile.username,
    name: profile.full_name || '',
    bio: profile.bio || '',
    avatar: profile.avatar_url || '',
    is_admin: isAdmin,
    is_verified: isAdmin || Boolean(profile.is_verified),
    is_premium: isAdmin || vipActive,
    vip_until: vipUntil,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => (getToken() || readProfile() ? readProfile() : null));
  const [loading, setLoading] = useState(true);

  // Supabase profilini bulutga sinxronlash.
  useEffect(() => {
    if (!user) return;
    upsertProfile({
      username: user.username,
      full_name: user.name || user.username,
      avatar_url: user.avatar || '',
      bio: user.bio || '',
      zamin_coins: getCoins(),
    }).catch(() => {});
  }, [user]);

  // Ochilishda bulutdagi eng so'nggi avatarni mahalliy holatga olib kelamiz.
  useEffect(() => {
    const cached = readProfile();
    if (!cached?.username) return;
    let alive = true;
    fetchCloudProfile(cached.username)
      .then((cloud) => {
        if (!alive || !cloud?.avatar_url) return;
        const merged = { ...cached, avatar: cloud.avatar_url, name: cloud.full_name || cached.name };
        setUserState(merged);
        saveProfile(merged);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Realtime: menga yangi xabar / bildirishnoma kelganda telefon ekraniga
  // Web Notification chiqadi (ruxsat 'granted' bo'lsa).
  useEffect(() => {
    const username = user?.username;
    if (!username) return;
    return subscribePushNotifications(username);
  }, [user?.username]);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api<{ user: User }>('/me')
      .then((data) => {
        setUserState(data.user);
        saveProfile(data.user);
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  /**
   * Lokal backend mavjud bo'lsa (dev muhitda) eski bo'limlar uchun sessiya oladi.
   * Vercel'da bu shunchaki jim o'tkazib yuboriladi - auth Supabase orqali ishlaydi.
   */
  const mirrorLocalSession = async (
    username: string,
    password: string,
    mode: 'login' | 'register'
  ): Promise<User | null> => {
    try {
      const data =
        mode === 'register'
          ? await api<AuthResponse>('/register', {
              method: 'POST',
              body: { username, email: `${username}@instazamin.uz`, password },
            })
          : await api<AuthResponse>('/login', {
              method: 'POST',
              body: { login: username, password },
            });
      setToken(data.token);
      return data.user;
    } catch {
      return null;
    }
  };

  /** Supabase'dan kelgan profilni sessiyaga o'rnatadi. */
  const applyCloudUser = (profile: CloudProfile, localUser: User | null) => {
    const sessionUser = localUser ?? profileToUser(profile);
    setUserState(sessionUser);
    saveProfile(sessionUser);
  };

  const login = async (loginValue: string, password: string) => {
    const username = loginValue.trim();
    if (!supabase) throw new Error('Supabase sozlanmagan');
    if (!password) throw new Error("❌ Parol noto'g'ri! Qaytadan urinib ko'ring");

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Foydalanuvchi topilmadi, ro'yxatdan o'ting");

    const profile = data as CloudProfile;
    const stored = (profile.password_hash || '').trim();

    if (stored) {
      // Parol QAT'IY tekshiriladi — noto'g'ri parol bilan kirish taqiqlanadi.
      const hash = await hashPassword(password);
      if (hash !== stored) throw new Error("❌ Parol noto'g'ri! Qaytadan urinib ko'ring");
    } else {
      // Eski akkaunt (password_hash hali yo'q):
      //  - 'admin' → faqat belgilangan admin paroli qabul qilinadi;
      //  - boshqalar → birinchi kirishdagi parol muhrlanadi (keyingi safar faqat shu parol).
      if (username.toLowerCase() === 'admin' && password !== ADMIN_PASSWORD) {
        throw new Error("❌ Parol noto'g'ri! Qaytadan urinib ko'ring");
      }
      const seal = await hashPassword(password);
      const { error: sealError } = await supabase
        .from('profiles')
        .update({ password_hash: seal })
        .eq('username', username);
      if (sealError) console.error('Parol muhrlash xatosi:', sealError.message);
    }

    const localUser = await mirrorLocalSession(username, password, 'login');
    applyCloudUser(profile, localUser);
  };

  const register = async (username: string, email: string, password: string) => {
    const clean = username.trim();
    if (!supabase) throw new Error('Supabase sozlanmagan');
    if (password.length < 6) {
      throw new Error("❌ Parol kamida 6 ta belgidan iborat bo'lishi kerak");
    }

    const { data: existing, error: checkError } = await supabase
      .from('profiles')
      .select('username')
      .eq('username', clean)
      .maybeSingle();
    if (checkError) throw new Error(checkError.message);
    if (existing) throw new Error('Bu username band');

    // Parol xeshlanib, profiles.password_hash ustuniga saqlanadi.
    const passwordHash = await hashPassword(password);

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        username: clean,
        full_name: clean,
        avatar_url: '',
        bio: '',
        zamin_coins: 20,
        password_hash: passwordHash,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    const localUser = await mirrorLocalSession(clean, password, 'register');
    void email;
    applyCloudUser(data as CloudProfile, localUser);
  };

  const logout = async () => {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* token allaqachon yaroqsiz bo'lishi mumkin */
    }
    setToken(null);
    setUserState(null);
    saveProfile(null);
    lockAdmin();
  };

  const setUser = (u: User) => {
    setUserState(u);
    saveProfile(u);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth faqat AuthProvider ichida ishlatiladi');
  return ctx;
}
