import { supabase } from './supabase';

/*
 * Supabase "Jonli Xonalar" qatlami.
 * Jadvallar:
 *   live_rooms(id uuid, title, host_username, host_avatar, phone_verified,
 *              listeners_count, is_active, created_at)
 *   room_messages(id uuid, room_id, username, text, created_at)
 */

export interface LiveRoom {
  id: string;
  title: string;
  host_username: string;
  host_avatar: string | null;
  phone_verified: string | null;
  listeners_count: number | null;
  is_active: boolean | null;
  created_at: string;
}

export const LIVE_ROOM_TTL_MS = 12 * 60 * 60 * 1000;

export function roomRemainingMs(room: Pick<LiveRoom, 'created_at'>, now = Date.now()): number {
  const created = Date.parse(room.created_at);
  if (Number.isNaN(created)) return 0;
  return Math.max(0, created + LIVE_ROOM_TTL_MS - now);
}

export function isRoomExpired(room: Pick<LiveRoom, 'created_at'>, now = Date.now()): boolean {
  return roomRemainingMs(room, now) <= 0;
}

export function formatRoomRemaining(ms: number): string {
  const totalMin = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h <= 0) return `${m} daqiqa qoldi`;
  return `${h} soat ${m} daqiqa qoldi`;
}

export interface LiveRoomMessage {
  id: string;
  room_id: string;
  username: string;
  text: string;
  created_at: string;
}

/** Barcha aktiv jonli xonalar (yangidan esgacha). */
export async function fetchLiveRooms(): Promise<LiveRoom[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('live_rooms')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return [];
    const now = Date.now();
    const rooms = ((data as LiveRoom[]) ?? []).filter((r) => !isRoomExpired(r, now));
    // 12 soat to'lgan xonalarni fonda yopamiz.
    const expired = ((data as LiveRoom[]) ?? []).filter((r) => isRoomExpired(r, now));
    for (const r of expired) {
      void supabase.from('live_rooms').update({ is_active: false }).eq('id', r.id);
    }
    return rooms;
  } catch {
    return [];
  }
}

/**
 * Xonalarni real-time kuzatish: Postgres Changes + zaxira so'rov (polling).
 * Ikkalasi ham ishlasa — bir xil natija qaytadi, ikkalamasi o'chiriladi.
 */
export function subscribeLiveRooms(cb: (rooms: LiveRoom[]) => void): () => void {
  let stopped = false;
  const refresh = () => {
    if (stopped) return;
    fetchLiveRooms()
      .then((rooms) => {
        if (!stopped) cb(rooms);
      })
      .catch(() => {});
  };

  refresh();
  const poll = window.setInterval(refresh, 20000);

  let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  try {
    if (supabase) {
      channel = supabase
        .channel(`live-rooms-${Math.random().toString(36).slice(2, 8)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_rooms' }, refresh)
        .subscribe();
    }
  } catch {
    channel = null;
  }

  return () => {
    stopped = true;
    window.clearInterval(poll);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

/** Yangi xona ochish (faqat tasdiqlanganidan keyin chaqiriladi). */
export async function createLiveRoom(input: {
  title: string;
  host: string;
  hostAvatar?: string | null;
  phone?: string | null;
}): Promise<LiveRoom | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('live_rooms')
      .insert({
        title: input.title.trim().slice(0, 60),
        host_username: input.host,
        host_avatar: input.hostAvatar || null,
        phone_verified: input.phone || null,
        listeners_count: 1,
        is_active: true,
      })
      .select()
      .single();
    if (error || !data) return null;
    return data as LiveRoom;
  } catch {
    return null;
  }
}

/** Xonaning o'tmishdagi xabarlari. */
export async function fetchRoomMessages(roomId: string): Promise<LiveRoomMessage[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('room_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(200);
    if (error) return [];
    return (data as LiveRoomMessage[]) ?? [];
  } catch {
    return [];
  }
}

/** Xona chato'g'ida xabarlarni real-time kuzatish (+ zaxira polling). */
export function subscribeRoomMessages(roomId: string, cb: (messages: LiveRoomMessage[]) => void): () => void {
  let stopped = false;
  const refresh = () => {
    if (stopped) return;
    fetchRoomMessages(roomId)
      .then((list) => {
        if (!stopped) cb(list);
      })
      .catch(() => {});
  };

  refresh();
  const poll = window.setInterval(refresh, 6000);

  let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  try {
    if (supabase) {
      channel = supabase
        .channel(`room-msgs-${roomId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` },
          refresh
        )
        .subscribe();
    }
  } catch {
    channel = null;
  }

  return () => {
    stopped = true;
    window.clearInterval(poll);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

/** Xona chato'ga xabar yuborish. */
export async function sendRoomMessage(roomId: string, username: string, text: string): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('room_messages').insert({
      room_id: roomId,
      username,
      text: text.slice(0, 400),
    });
  } catch {
    /* jim o'tamiz */
  }
}

/** Xonani yopish (faqat egasi uchun — xato bo'lsa jim). */
export async function setRoomActive(roomId: string, active: boolean): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('live_rooms').update({ is_active: active }).eq('id', roomId);
  } catch {
    /* jim o'tamiz */
  }
}
