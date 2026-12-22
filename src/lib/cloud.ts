import { supabase } from './supabase';

/*
 * Supabase bulutli baza qatlami.
 * Jadvallar: profiles(username, full_name, avatar_url, bio, zamin_coins),
 * posts(id, username, caption, media_url, created_at, user_id),
 * messages(id, sender_username, receiver_username, text, created_at).
 */

export interface CloudProfile {
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  zamin_coins: number | null;
}

export interface CloudPost {
  id: string;
  username: string;
  caption: string | null;
  media_url: string | null;
  media_type?: string | null;
  likes_count?: number | null;
  created_at: string;
  user_id?: string | null;
}

export interface CloudMessage {
  id: number;
  sender_username: string;
  receiver_username: string;
  text: string;
  created_at: string;
}

/* ---------------- profiles ---------------- */

export async function upsertProfile(profile: CloudProfile): Promise<void> {
  if (!supabase) return;
  await supabase.from('profiles').upsert(profile, { onConflict: 'username' });
}

export async function fetchCloudProfile(username: string): Promise<CloudProfile | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  return (data as CloudProfile) || null;
}

export async function fetchCloudPostsByUsername(username: string): Promise<CloudPost[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('posts')
    .select('*')
    .eq('username', username)
    .order('created_at', { ascending: false })
    .limit(60);
  return (data as CloudPost[]) || [];
}

export async function fetchProfiles(): Promise<CloudProfile[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('profiles').select('*').order('username').limit(200);
  return (data as CloudProfile[]) || [];
}

/** Unikal kanal nomi - bir xil kanalga qayta .on() qo'shilmasin. */
function uniqueChannel(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ---------------- posts ---------------- */

/** Har bir foydalanuvchi uchun barqaror UUID (Supabase user_id ustuni uchun). */
function cloudUserId(username: string): string {
  const key = `instazamin_cloud_uid_${username}`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export async function createCloudPost(post: {
  username: string;
  caption: string;
  media_url: string;
}): Promise<CloudPost | null> {
  if (!supabase) return null;
  const { data } = await supabase
    .from('posts')
    .insert({ ...post, user_id: cloudUserId(post.username) })
    .select()
    .single();
  return (data as CloudPost) || null;
}

export async function fetchCloudPosts(): Promise<CloudPost[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(40);
  return (data as CloudPost[]) || [];
}

/** Yangi post qo'shilganda real vaqtda chaqiriladi. */
export function subscribeCloudPosts(onNew: (post: CloudPost) => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(uniqueChannel('cloud-posts'))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (payload) => {
      onNew(payload.new as CloudPost);
    })
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

/** Postning like sonini o'zgartiradi (+1 / -1). */
export async function updateCloudPostLikes(id: string, delta: number): Promise<number | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('posts').select('likes_count').eq('id', id).single();
  const current = (data as { likes_count: number | null } | null)?.likes_count ?? 0;
  const next = Math.max(0, current + delta);
  await supabase.from('posts').update({ likes_count: next }).eq('id', id);
  return next;
}

/* ---------------- messages ---------------- */

export async function sendCloudMessage(msg: {
  sender_username: string;
  receiver_username: string;
  text: string;
}): Promise<CloudMessage | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('messages').insert(msg).select().single();
  return (data as CloudMessage) || null;
}

export async function fetchCloudMessages(a: string, b: string): Promise<CloudMessage[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('messages')
    .select('*')
    .or(
      `and(sender_username.eq.${a},receiver_username.eq.${b}),and(sender_username.eq.${b},receiver_username.eq.${a})`
    )
    .order('created_at')
    .limit(200);
  return (data as CloudMessage[]) || [];
}

/** Menga kelayotgan xabarlarni real vaqtda tinglash. */
/** Menga kelgan xabarlar (oxirgi xabar vaqtini aniqlash uchun). */
export async function fetchIncomingMessages(username: string): Promise<CloudMessage[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('receiver_username', username)
    .order('created_at', { ascending: false })
    .limit(200);
  return (data as CloudMessage[]) || [];
}

export function subscribeCloudMessages(
  username: string,
  onNew: (message: CloudMessage) => void
): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(uniqueChannel(`cloud-messages-${username}`))
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_username=eq.${username}` },
      (payload) => onNew(payload.new as CloudMessage)
    )
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

/** Media'ni Supabase Storage'ga yuklaydi (media bucket bo'lsa); aks holda null. */
export async function uploadMedia(dataUrl: string, folder = 'posts'): Promise<string | null> {
  if (!supabase) return null;
  try {
    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
    if (!match) return null;
    const mime = match[1];
    const ext = (mime.split('/')[1] || 'bin').replace('jpeg', 'jpg').split('+')[0];
    const bytes = Uint8Array.from(atob(match[2]), (ch) => ch.charCodeAt(0));
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('media').upload(path, bytes, { contentType: mime });
    if (error) return null;
    return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
  } catch {
    return null;
  }
}
