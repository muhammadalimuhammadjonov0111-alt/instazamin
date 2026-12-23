import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import { supabase } from '../lib/supabase';
import { fetchCloudProfile, upsertProfile, type CloudProfile } from '../lib/cloud';
import { getCoins } from '../lib/useCoins';
import { lockAdmin } from '../lib/adminGate';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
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
  return {
    id: idFromUsername(profile.username),
    username: profile.username,
    name: profile.full_name || '',
    bio: profile.bio || '',
    avatar: profile.avatar_url || '',
    is_admin: isAdmin,
    is_verified: isAdmin,
    is_premium: isAdmin,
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
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Foydalanuvchi topilmadi, ro'yxatdan o'ting");
    const localUser = await mirrorLocalSession(username, password, 'login');
    applyCloudUser(data as CloudProfile, localUser);
  };

  const register = async (username: string, email: string, password: string) => {
    const clean = username.trim();
    if (!supabase) throw new Error('Supabase sozlanmagan');
    const { data: existing, error: checkError } = await supabase
      .from('profiles')
      .select('username')
      .eq('username', clean)
      .maybeSingle();
    if (checkError) throw new Error(checkError.message);
    if (existing) throw new Error('Bu username band');

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        username: clean,
        full_name: clean,
        avatar_url: '',
        bio: '',
        zamin_coins: 20,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    const localUser = await mirrorLocalSession(clean, password, 'register');
    void email;
    applyCloudUser(data as CloudProfile, localUser);
  };

  const demoLogin = async () => {
    const data = await api<AuthResponse>('/demo', { method: 'POST' });
    setToken(data.token);
    setUserState(data.user);
    saveProfile(data.user);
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
    <AuthContext.Provider value={{ user, loading, login, register, demoLogin, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth faqat AuthProvider ichida ishlatiladi');
  return ctx;
}
