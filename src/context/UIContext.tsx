import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Post } from '../types';

interface UIContextValue {
  createOpen: boolean;
  openCreate: () => void;
  closeCreate: () => void;
  createdPost: Post | null;
  notifyPostCreated: (post: Post) => void;
  clearCreatedPost: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

/** Global UI holati: Create modal va yangi post haqida xabar. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [createdPost, setCreatedPost] = useState<Post | null>(null);

  const openCreate = useCallback(() => setCreateOpen(true), []);
  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const notifyPostCreated = useCallback((post: Post) => setCreatedPost(post), []);
  const clearCreatedPost = useCallback(() => setCreatedPost(null), []);

  return (
    <UIContext.Provider
      value={{ createOpen, openCreate, closeCreate, createdPost, notifyPostCreated, clearCreatedPost }}
    >
      {children}
    </UIContext.Provider>
  );
}

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI faqat UIProvider ichida ishlatiladi');
  return ctx;
}
