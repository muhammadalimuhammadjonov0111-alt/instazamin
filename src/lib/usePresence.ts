import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/**
 * Supabase Presence orqali hozir saytda faol foydalanuvchilar.
 * Har 30 soniyada holat yangilanadi.
 */
export function usePresence(username?: string): string[] {
  const [online, setOnline] = useState<string[]>([]);

  useEffect(() => {
    if (!supabase || !username) return;
    const channelName = `online-users-${username}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase.channel(channelName, {
      config: { presence: { key: username } },
    });
    const sync = () => {
      const state = channel.presenceState() as Record<string, unknown>;
      setOnline(Object.keys(state));
    };
    channel
      .on('presence', { event: 'sync' }, sync)
      .on('presence', { event: 'join' }, sync)
      .on('presence', { event: 'leave' }, sync)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.track({ online_at: new Date().toISOString() }).catch(() => {});
        }
      });

    const timer = window.setInterval(() => {
      channel.track({ online_at: new Date().toISOString() }).catch(() => {});
    }, 30000);

    return () => {
      window.clearInterval(timer);
      supabase?.removeChannel(channel);
    };
  }, [username]);

  return online;
}
