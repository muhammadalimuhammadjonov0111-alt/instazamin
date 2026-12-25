import { supabase } from './supabase';
import { filterReal } from './demoUsers';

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
  is_verified?: boolean | null;
  vip_until?: string | null;
  followers?: string[] | null;
  following?: string[] | null;
  /** SHA-256 xesh (hex). Eski akkauntlarda null bo'lishi mumkin. */
  password_hash?: string | null;
}

/* ---------------- parol xeshlash ---------------- */

/**
 * Parolni SHA-256 xeshga (hex satr) aylantiradi.
 * Brauzerning o'rnatilgan crypto.subtle.digest orqali ishlaydi.
 */
export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Admin akkaunti uchun belgilangan kirish paroli.
 * 'admin' bazada password_hash bo'sh bo'lsa — faqat shu parol qabul qilinadi
 * va birinchi kirishda password_hash sifatida muhrlanadi.
 */
export const ADMIN_PASSWORD = '1qa2ws3ed4rf000999';

export interface CloudPost {
  id: string;
  username: string;
  caption: string | null;
  media_url: string | null;
  media_type?: string | null;
  image?: string | null;
  video_url?: string | null;
  type?: string | null;
  likes_count?: number | null;
  liked_by?: string[] | null;
  created_at: string;
  user_id?: string | null;
}

export interface CloudMessage {
  id: number;
  sender_username: string;
  receiver_username: string;
  text: string;
  created_at: string;
  msg_type?: string | null;
  audio_url?: string | null;
  video_note_url?: string | null;
  gift_name?: string | null;
  gift_coins?: number | null;
}

/** Yangi xabar qo'shimchi maydonlar bilan (audio/video_note/gift). */
export interface CloudMessageInsert {
  sender_username: string;
  receiver_username: string;
  text: string;
  msg_type?: string | null;
  audio_url?: string | null;
  video_note_url?: string | null;
  gift_name?: string | null;
  gift_coins?: number | null;
}

/* ---------------- maydonli xabarlar ---------------- */

export type CloudPayload =
  | { type: 'audio'; url: string; duration?: number }
  | { type: 'video_note'; url: string }
  | { type: 'gif'; url: string }
  | { type: 'gift'; gift_name: string; gift_coins: number };

/** Xabar payload'ini maydonli maydonlar (msg_type/audio_url/...) ham ishlatib chuquradi. */
export function parseCloudMessage(m: CloudMessage): CloudPayload | null {
  try {
    const data = JSON.parse(m.text);
    if (data && typeof data === 'object' && typeof data.type === 'string') {
      if (data.type === 'audio') return { type: 'audio', url: String(data.url || ''), duration: data.duration };
      if (data.type === 'video_note') return { type: 'video_note', url: String(data.url || '') };
      if (data.type === 'gif') return { type: 'gif', url: String(data.url || '') };
      if (data.type === 'gift') return { type: 'gift', gift_name: String(data.gift_name || ''), gift_coins: Number(data.gift_coins || 0) };
    }
  } catch {
    /* oddiy matn */
  }
  switch (m.msg_type) {
    case 'audio':
      if (m.audio_url) return { type: 'audio', url: m.audio_url };
      return null;
    case 'video_note':
      if (m.video_note_url) return { type: 'video_note', url: m.video_note_url };
      return null;
    case 'gift':
      if (m.gift_name) return { type: 'gift', gift_name: m.gift_name, gift_coins: m.gift_coins ?? 0 };
      return null;
    default:
      return null;
  }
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
  // Soxta demo (seed) akkauntlari ro'yxatga tushmaydi.
  return filterReal((data as CloudProfile[]) || []);
}

/**
 * Bulutli foydalanuvchini kuzatish/qo'yib yuborish.
 * Asosiy manba: profiles.followers massivi (real, barcha qurilmada).
 * Qo'shimcha: agar `follows` jadvali mavjud bo'lsa, u ham yangilanadi.
 */
export async function toggleCloudFollow(username: string, me: string): Promise<{ following: boolean }> {
  if (!supabase || !me || username === me) return { following: false };
  const { data } = await supabase.from('profiles').select('followers').eq('username', username).maybeSingle();
  const list = Array.isArray(data?.followers) ? (data!.followers as string[]) : [];
  const following = list.includes(me);
  const next = following ? list.filter((u) => u !== me) : [...list, me];
  await supabase.from('profiles').update({ followers: next }).eq('username', username);

  // follows jadvali bo'lsa — uni ham sinxron qilamiz (100% online)
  try {
    if (following) {
      await supabase.from('follows').delete().eq('follower', me).eq('following', username);
    } else {
      await supabase.from('follows').insert({ follower: me, following: username });
    }
  } catch {
    /* follows jadvali yo'q — profiles yetarli */
  }

  // mening following ro'yxatimni ham yangilaymiz
  try {
    const mine = await supabase.from('profiles').select('following').eq('username', me).maybeSingle();
    const myList = Array.isArray(mine.data?.following) ? (mine.data!.following as string[]) : [];
    const myNext = following ? myList.filter((u) => u !== username) : Array.from(new Set([...myList, username]));
    await supabase.from('profiles').update({ following: myNext }).eq('username', me);
  } catch {
    /* ixtiyoriy */
  }
  return { following: !following };
}

/** Men kimni kuzatyapman (profiles.following massivi). */
export async function fetchFollowingList(me: string): Promise<string[]> {
  if (!supabase || !me) return [];
  const { data } = await supabase.from('profiles').select('following').eq('username', me).maybeSingle();
  return Array.isArray(data?.following) ? (data!.following as string[]) : [];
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
  const mediaType =
    /^data:video/.test(post.media_url) || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(post.media_url)
      ? 'video'
      : 'image';
  const { data } = await supabase
    .from('posts')
    .insert({ ...post, media_type: mediaType, user_id: cloudUserId(post.username) })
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

export async function sendCloudMessage(msg: CloudMessageInsert): Promise<CloudMessage | null> {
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

/* ---------------- post izohlari (messages orqali) ---------------- */

/** Izohlar `messages`da receiver = "post:<id>" ko'rinishida saqlanadi. */
export async function fetchCloudComments(postId: string): Promise<CloudMessage[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('receiver_username', `post:${postId}`)
    .order('created_at')
    .limit(200);
  return (data as CloudMessage[]) || [];
}

export async function addCloudComment(postId: string, username: string, text: string) {
  return sendCloudMessage({ sender_username: username, receiver_username: `post:${postId}`, text });
}

export function subscribeCloudComments(postId: string, onNew: (m: CloudMessage) => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(uniqueChannel(`cloud-comments-${postId}`))
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_username=eq.post:${postId}` },
      (payload) => onNew(payload.new as CloudMessage)
    )
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

/** Bulutdagi jami postlar va Reels soni. */
export async function fetchCloudStats(): Promise<{ posts: number; reels: number }> {
  if (!supabase) return { posts: 0, reels: 0 };
  const [all, videos] = await Promise.all([
    supabase.from('posts').select('*', { count: 'exact', head: true }),
    supabase.from('posts').select('*', { count: 'exact', head: true }).eq('media_type', 'video'),
  ]);
  return { posts: all.count || 0, reels: videos.count || 0 };
}

/* ---------------- bildirishnomalar ---------------- */

export interface CloudNotification {
  id: number;
  from: string;
  type: string;
  text: string;
  created_at: string;
}

/** Boshqa foydalanuvchiga bildirishnoma yuboradi (receiver = "notif:<username>"). */
export async function sendCloudNotification(to: string, from: string, type: string, text: string): Promise<void> {
  if (!supabase || !to || !from || to === from) return;
  await supabase.from('messages').insert({
    sender_username: from,
    receiver_username: `notif:${to}`,
    text: JSON.stringify({ type, text, from }),
  });
  // "notifications" jadvaliga ham yoziladi
  // (jadval: id, created_at, to_username, from_username, type, text, is_read).
  try {
    await supabase.from('notifications').insert({
      to_username: to,
      from_username: from,
      type,
      text,
    });
  } catch {
    /* notifications jadvali mavjud bo'lmasa o'tarsinmas */
  }
}

/** Profil zamin_coinsini real vaqtda yangilaydi (gift, o'yin natijasi kabi). */
export async function addProfileCoins(username: string, delta: number): Promise<boolean> {
  if (!supabase || !username || !delta) return false;
  const { data } = await supabase.from('profiles').select('zamin_coins').eq('username', username).maybeSingle();
  const current = Number((data as { zamin_coins?: number | null } | null)?.zamin_coins || 0);
  const { error } = await supabase
    .from('profiles')
    .update({ zamin_coins: Math.max(0, current + delta) })
    .eq('username', username);
  if (error) console.error('ZaminCoin yangilash xatosi:', error.message);
  return !error;
}

export function parseCloudNotification(m: CloudMessage): CloudNotification | null {
  try {
    const d = JSON.parse(m.text);
    return { id: m.id, from: m.sender_username, type: d.type || 'info', text: d.text || '', created_at: m.created_at };
  } catch {
    return null;
  }
}

export async function fetchCloudNotifications(username: string): Promise<CloudMessage[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('receiver_username', `notif:${username}`)
    .order('created_at', { ascending: false })
    .limit(50);
  return (data as CloudMessage[]) || [];
}

export function subscribeCloudNotifications(username: string, onNew: (m: CloudMessage) => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(uniqueChannel(`cloud-notifs-${username}`))
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_username=eq.notif:${username}` },
      (payload) => onNew(payload.new as CloudMessage)
    )
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

/** Profilni Supabase'ga saqlaydi (username o'zgargan bo'lsa eskisini ko'chiradi). */
export async function saveCloudProfile(profile: CloudProfile, oldUsername?: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('profiles').upsert(profile, { onConflict: 'username' });
  if (error) {
    console.error('Supabase profil saqlash xatosi:', error.message);
    return false;
  }
  if (oldUsername && oldUsername !== profile.username) {
    await supabase.from('profiles').delete().eq('username', oldUsername);
  }
  return true;
}

/** Like holatini Supabase'da saqlaydi: liked_by massivi + likes_count. */
export async function updateCloudPostLikedBy(id: string, likedBy: string[]): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('posts')
    .update({ liked_by: likedBy, likes_count: likedBy.length })
    .eq('id', id);
  if (error) console.error('Like yangilash xatosi:', error.message);
}

/* ---------------- admin amallari ---------------- */

/** Admin: foydalanuvchiga tanga berish. */
export async function grantCloudCoins(username: string, amount: number): Promise<boolean> {
  if (!supabase || !amount) return false;
  const { data } = await supabase.from('profiles').select('zamin_coins').eq('username', username).single();
  const current = Number((data as { zamin_coins: number | null } | null)?.zamin_coins || 0);
  const { error } = await supabase
    .from('profiles')
    .update({ zamin_coins: Math.max(0, current + amount) })
    .eq('username', username);
  if (error) console.error('Tanga berish xatosi:', error.message);
  return !error;
}

/** Admin: postni o'chirish. */
export async function deleteCloudPost(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) console.error("Post o'chirish xatosi:", error.message);
  return !error;
}

/* ---------------- avatar keshi va izohlarni o'chirish ---------------- */

let avatarCache: Record<string, string> | null = null;

/** Barcha profillarning avatar manzillari (bir marta yuklanadi). */
export async function getProfileAvatarMap(force = false): Promise<Record<string, string>> {
  if (avatarCache && !force) return avatarCache;
  const list = await fetchProfiles();
  const map: Record<string, string> = {};
  for (const p of list) map[p.username] = p.avatar_url || '';
  avatarCache = map;
  return map;
}

/** Izoh/xabarni o'chirish (o'ziniki bo'lsa). */
export async function deleteCloudMessage(id: number): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('messages').delete().eq('id', id);
  if (error) console.error("Xabar o'chirish xatosi:", error.message);
  return !error;
}

/** Suhbatdagi kelgan xabarlarni bazada o'qilgan deb belgilaydi. */
export async function markCloudMessagesRead(me: string, partner: string): Promise<void> {
  if (!supabase || !me || !partner) return;
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('receiver_username', me)
    .eq('sender_username', partner)
    .or('is_read.is.null,is_read.eq.false');
  if (error) console.error("O'qilgan belgilash xatosi:", error.message);
}

/** Foydalanuvchi postlaridagi avatarni yangilaydi. */
export async function updatePostsAvatar(username: string, avatarUrl: string): Promise<void> {
  if (!supabase || !username) return;
  const { error } = await supabase.from('posts').update({ user_avatar: avatarUrl }).eq('username', username);
  if (error) console.error('Post avatarlarini yangilash xatosi:', error.message);
}

/* ---------------- saqlangan postlar (Supabase messages orqali, real-time) ----------------
   "saved_posts" jadvali yo'q, shuning uchun saqlash `messages` jadvalida
   receiver_username = "save:<username>" ko'rinishida saqlanadi (text = postId).
   Bu 100% Supabase'da turadi va boshqa qurilmadan ham o'qiladi. */

export async function fetchSavedPostIds(username: string): Promise<string[]> {
  if (!supabase || !username) return [];
  const { data } = await supabase
    .from('messages')
    .select('id, text')
    .eq('receiver_username', `save:${username}`)
    .order('created_at', { ascending: false })
    .limit(500);
  return Array.from(new Set(((data as { text: string }[]) || []).map((r) => String(r.text)).filter(Boolean)));
}

/** Saqlash/bekor qilish. Qaytaradi: hozir saqlanganmi. */
export async function toggleSavedPost(username: string, postId: string): Promise<boolean> {
  if (!supabase || !username || !postId) return false;
  const { data } = await supabase
    .from('messages')
    .select('id')
    .eq('receiver_username', `save:${username}`)
    .eq('text', postId)
    .limit(1);
  const existing = (data as { id: number }[]) || [];
  if (existing.length > 0) {
    await supabase.from('messages').delete().eq('id', existing[0].id);
    return false;
  }
  await supabase.from('messages').insert({
    sender_username: username,
    receiver_username: `save:${username}`,
    text: postId,
  });
  return true;
}

export function subscribeSavedPosts(username: string, onChange: () => void): () => void {
  if (!supabase || !username) return () => {};
  const channel = supabase
    .channel(uniqueChannel(`saved-${username}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages', filter: `receiver_username=eq.save:${username}` },
      () => onChange()
    )
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

/** Bitta postni id bo'yicha olish (Postga o'tish / to'liq ko'rish). */
export async function fetchCloudPostById(id: string): Promise<CloudPost | null> {
  if (!supabase || !id) return null;
  const { data } = await supabase.from('posts').select('*').eq('id', id).maybeSingle();
  return (data as CloudPost) || null;
}

/** Post captionni yangilash (egasi). */
export async function updateCloudPostCaption(id: string, caption: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('posts').update({ caption }).eq('id', id);
  if (error) console.error('Post yangilash xatosi:', error.message);
  return !error;
}
