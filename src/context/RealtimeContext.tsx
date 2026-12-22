import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getToken } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import type { Conversation, RealtimeEvent } from '../types';
import { getPrefs } from '../lib/usePrefs';

interface RealtimeContextValue {
  lastEvent: RealtimeEvent | null;
  unread: number;
  notifUnread: number;
  refreshUnread: () => Promise<void>;
  refreshNotifUnread: () => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
  const [unread, setUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    try {
      const { conversations } = await api<{ conversations: Conversation[] }>('/conversations');
      setUnread(conversations.reduce((sum, c) => sum + (c.unread || 0), 0));
    } catch {
      /* ignore */
    }
  }, []);

  const refreshNotifUnread = useCallback(async () => {
    try {
      const { notifications } = await api<{ notifications: { read: boolean | number }[] }>('/notifications');
      setNotifUnread(notifications.filter((n) => !n.read).length);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      setNotifUnread(0);
      return;
    }
    refreshNotifUnread();
    const token = getToken();
    const es = new EventSource(`/api/events?token=${encodeURIComponent(token || '')}`);

    const onMessage = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        setLastEvent({ type: 'message', data });
        const preview = data.message.text || (data.message.image ? 'rasm' : 'post');
        if (getPrefs().notifMessages) showToast(`${data.from.username}: ${preview}`);
        refreshUnread();
      } catch {
        /* ignore */
      }
    };
    const onReaction = (e: MessageEvent) => {
      try {
        setLastEvent({ type: 'reaction', data: JSON.parse(e.data) });
      } catch {
        /* ignore */
      }
    };
    const onMessageUpdate = (e: MessageEvent) => {
      try {
        setLastEvent({ type: 'message-update', data: JSON.parse(e.data) });
      } catch {
        /* ignore */
      }
    };
    const onNotification = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        setLastEvent({ type: 'notification', data });
        setNotifUnread((n) => n + 1);
        {
          const prefs = getPrefs();
          const type = data.type || '';
          const allowed =
            type === 'like' || type === 'story_like'
              ? prefs.notifLikes
              : type === 'comment' || type === 'reply'
                ? prefs.notifComments
                : prefs.notifCoins;
          if (allowed) showToast(data.text);
        }
      } catch {
        /* ignore */
      }
    };

    es.addEventListener('message', onMessage);
    es.addEventListener('reaction', onReaction);
    es.addEventListener('message-update', onMessageUpdate);
    es.addEventListener('notification', onNotification);

    refreshUnread();
    return () => es.close();
  }, [user, showToast, refreshUnread, refreshNotifUnread]);

  return (
    <RealtimeContext.Provider value={{ lastEvent, unread, notifUnread, refreshUnread, refreshNotifUnread }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime faqat RealtimeProvider ichida ishlatiladi');
  return ctx;
}
