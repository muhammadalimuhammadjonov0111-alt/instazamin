import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import type { AuthResponse, User } from '../types';
import { upsertProfile } from '../lib/cloud';
import { getCoins } from '../lib/useCoins';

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

/** Profilni tez ko'rsatish uchun localStorage keshi. */
function readProfile(): User | null {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => (getToken() ? readProfile() : null));

  // Supabase bulutli bazadagi profiles jadvalini yangilab turamiz.
  useEffect(() => {
    if (!user) return;
    upsertProfile({
      username: user.username,
      full_name: user.name || '',
      avatar_url: user.avatar || '',
      bio: user.bio || '',
      zamin_coins: getCoins(),
    }).catch(() => {});
  }, [user]);
  const [loading, setLoading] = useState(true);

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
        saveProfile(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (loginValue: string, password: string) => {
    const data = await api<AuthResponse>('/login', { method: 'POST', body: { login: loginValue, password } });
    setToken(data.token);
    setUserState(data.user);
    saveProfile(data.user);
  };

  const register = async (username: string, email: string, password: string) => {
    const data = await api<AuthResponse>('/register', { method: 'POST', body: { username, email, password } });
    setToken(data.token);
    setUserState(data.user);
    saveProfile(data.user);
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
