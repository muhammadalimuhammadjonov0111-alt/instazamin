import { supabase } from './supabase';
import { fetchPaymentRequests, type MarketListing, type PaymentRequest, type SponsoredAd } from './monetization';

/** Admin panel uchun to'g'ridan-to'g'ri Supabase ma'lumotlari (serversiz). */

export interface AdminProfile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  zamin_coins: number | null;
  is_verified: boolean | null;
  created_at: string;
  last_seen: string | null;
  vip_until: string | null;
  followers: string[] | null;
  following: string[] | null;
}

export interface AdminPost {
  id: string;
  user_id: string;
  username: string | null;
  user_avatar: string | null;
  media_url: string | null;
  caption: string | null;
  likes_count: number | null;
  views_count: number | null;
  liked_by: string[] | null;
  created_at: string;
}

export interface AdminMessage {
  id: string;
  sender_username: string | null;
  receiver_username: string | null;
  text: string | null;
  created_at: string;
  is_read: boolean | null;
  msg_type: string | null;
  gift_name: string | null;
  gift_coins: number | null;
}

export interface AdminNotification {
  id: string;
  to_username: string | null;
  from_username: string | null;
  type: string | null;
  post_id: string | null;
  text: string | null;
  is_read: boolean | null;
  created_at: string;
}

export interface AdminLiveRoom {
  id: string;
  title: string | null;
  host_username: string | null;
  listeners_count: number | null;
  is_active: boolean | null;
  created_at: string;
}

export interface AdminRoomMessage {
  id: string;
  room_id: string;
  username: string | null;
  text: string | null;
  created_at: string;
}

export interface AdminComment {
  id: string;
  text: string;
  created_at: string;
  username: string | null;
  post_id: string | null;
}

export interface AdminSnapshot {
  profiles: AdminProfile[];
  posts: AdminPost[];
  messages: AdminMessage[];
  notifications: AdminNotification[];
  payments: PaymentRequest[];
  listings: MarketListing[];
  ads: SponsoredAd[];
  rooms: AdminLiveRoom[];
  roomMessages: AdminRoomMessage[];
  comments: AdminComment[];
}

const db = () => {
  if (!supabase) throw new Error('Supabase ulanmagan');
  return supabase;
};

async function safeSelect<T>(table: string, columns: string, limit = 300): Promise<T[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return [];
    return (data as T[]) || [];
  } catch {
    return [];
  }
}

/** Barcha jadvallarni bir vaqtda, xatolarga chidamli tarzda yuklaydi. */
export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  const [profiles, posts, messages, notifications, payments, listings, ads, rooms, roomMessages, comments] =
    await Promise.allSettled([
      safeSelect<AdminProfile>('profiles', 'id,username,full_name,avatar_url,bio,zamin_coins,is_verified,created_at,last_seen,vip_until,followers,following', 500),
      safeSelect<AdminPost>('posts', 'id,user_id,username,user_avatar,media_url,caption,likes_count,views_count,liked_by,created_at', 120),
      safeSelect<AdminMessage>('messages', 'id,sender_username,receiver_username,text,created_at,is_read,msg_type,gift_name,gift_coins', 500),
      safeSelect<AdminNotification>('notifications', 'id,to_username,from_username,type,post_id,text,is_read,created_at', 500),
      fetchPaymentRequests(),
      safeSelect<MarketListing>('market_listings', '*', 200),
      safeSelect<SponsoredAd>('sponsored_ads', '*', 100),
      safeSelect<AdminLiveRoom>('live_rooms', 'id,title,host_username,listeners_count,is_active,created_at', 100),
      safeSelect<AdminRoomMessage>('room_messages', 'id,room_id,username,text,created_at', 300),
      safeSelect<AdminComment>('comments', 'id,text,created_at,username,post_id', 300),
    ]);

  const value = <T>(r: PromiseSettledResult<T[]>): T[] => (r.status === 'fulfilled' ? r.value : []);
  return {
    profiles: value(profiles),
    posts: value(posts),
    messages: value(messages),
    notifications: value(notifications),
    payments: value(payments),
    listings: value(listings),
    ads: value(ads),
    rooms: value(rooms),
    roomMessages: value(roomMessages),
    comments: value(comments),
  };
}

export interface AdminDay {
  date: string;
  label: string;
  posts: number;
  comments: number;
  messages: number;
  users: number;
  payments: number;
}

const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

function dayKey(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** So'nggi N kunlik faollik grafikini haqiqiy Supabase yozuvlaridan yig'adi. */
export function buildDailySeries(snap: AdminSnapshot, days = 7): AdminDay[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const result: AdminDay[] = [];
  const map = new Map<string, AdminDay>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = dayKey(d.toISOString());
    const item: AdminDay = {
      date: key,
      label: `${d.getDate()} ${MONTHS[d.getMonth()]}`,
      posts: 0,
      comments: 0,
      messages: 0,
      users: 0,
      payments: 0,
    };
    result.push(item);
    map.set(key, item);
  }
  const add = (iso: string | null | undefined, field: keyof Omit<AdminDay, 'date' | 'label'>) => {
    const item = map.get(dayKey(iso));
    if (item) item[field] += 1;
  };
  snap.posts.forEach((p) => add(p.created_at, 'posts'));
  snap.comments.forEach((c) => add(c.created_at, 'comments'));
  snap.roomMessages.forEach((c) => add(c.created_at, 'comments'));
  snap.messages.forEach((m) => add(m.created_at, 'messages'));
  snap.profiles.forEach((p) => add(p.created_at, 'users'));
  snap.payments.forEach((p) => add(p.created_at, 'payments'));
  return result;
}

export function isVipActive(vipUntil: string | null | undefined): boolean {
  return Boolean(vipUntil && Date.parse(vipUntil) > Date.now());
}

export async function adminUpdateProfile(id: string, patch: Partial<AdminProfile>): Promise<void> {
  const { error } = await db().from('profiles').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminDeleteProfile(id: string): Promise<void> {
  const { error } = await db().from('profiles').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminDeletePost(id: string): Promise<void> {
  const { error } = await db().from('posts').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminDeleteMessage(id: string): Promise<void> {
  const { error } = await db().from('messages').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminDeleteNotification(id: string): Promise<void> {
  const { error } = await db().from('notifications').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminSendReply(from: string, to: string, text: string): Promise<void> {
  const { error } = await db()
    .from('messages')
    .insert({ sender_username: from, receiver_username: to, text, msg_type: 'text', is_read: false });
  if (error) throw new Error(error.message);
}

/** Barcha profillarga bildirishnoma yuborish (e'lon). */
export async function adminBroadcast(profiles: AdminProfile[], text: string, from = 'admin'): Promise<number> {
  const rows = profiles.map((p) => ({
    to_username: p.username,
    from_username: from,
    type: 'announcement',
    post_id: null,
    text,
    is_read: false,
  }));
  if (rows.length === 0) return 0;
  const { error } = await db().from('notifications').insert(rows);
  if (error) throw new Error(error.message);
  return rows.length;
}

export async function adminPublishPost(input: {
  user_id: string;
  username: string;
  media_url: string;
  caption: string;
}): Promise<void> {
  const { error } = await db().from('posts').insert({
    user_id: input.user_id,
    username: input.username,
    user_avatar: null,
    media_url: input.media_url,
    media_type: input.media_url.startsWith('data:video') ? 'video' : 'image',
    caption: input.caption,
    likes_count: 0,
    views_count: 0,
    liked_by: [],
  });
  if (error) throw new Error(error.message);
}

export async function adminCloseRoom(id: string): Promise<void> {
  const { error } = await db().from('live_rooms').update({ is_active: false }).eq('id', id);
  if (error) throw new Error(error.message);
}
