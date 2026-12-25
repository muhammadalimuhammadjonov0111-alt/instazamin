/* ===== Umumiy turlar ===== */

export interface User {
  id: number;
  username: string;
  name?: string;
  bio?: string;
  website?: string;
  avatar: string;
  is_verified?: boolean | number;
  is_admin?: boolean;
  is_premium?: boolean;
  vip_until?: string | null;
  is_private?: boolean;
  show_online?: boolean;
  role?: string;
  is_shadowbanned?: boolean;
  bonus_followers?: number;
}

export interface AdminUser extends User {
  followers: number;
  posts: number;
  created_at: string;
  is_verified: boolean;
  is_premium: boolean;
  is_admin: boolean;
  is_banned: boolean;
  is_shadowbanned: boolean;
  role: string;
  bonus_followers: number;
}

export interface UserWithEmail extends User {
  email?: string;
}

export interface Stats {
  followers: number;
  following: number;
  posts: number;
}

export interface ProfileData {
  user: User;
  stats: Stats;
  isFollowing: boolean;
  isMe: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

/* ===== Postlar ===== */

export type MediaType = 'image' | 'video';
export type PostKind = 'post' | 'reel';

export interface MediaItem {
  url: string;
  type: MediaType;
}

export interface Post {
  id: number;
  kind: PostKind;
  caption: string;
  location: string;
  created_at: string;
  archived: boolean;
  is_featured?: boolean;
  is_sponsored?: boolean;
  music?: string;
  unlock_at?: string | null;
  role?: string;
  user_id: number;
  username: string;
  name: string;
  avatar: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  media: MediaItem[];
  recentComments: { id: number; text: string; username: string }[];
}

export interface Highlight {
  id: number;
  title: string;
  image: string;
}

/* ===== Izohlar ===== */

export interface Comment {
  id: number;
  text: string;
  voice?: string;
  parent_id: number | null;
  created_at: string;
  user_id: number;
  username: string;
  avatar: string;
  likes: number;
  liked: boolean;
}

/* ===== Stories ===== */

export interface Story {
  id: number;
  image: string;
  text: string;
  created_at: string;
  seen: boolean;
}

export interface StoryGroup {
  user: User;
  stories: Story[];
}

/* ===== Chat ===== */

export interface Reaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface SharedPost {
  id: number;
  image: string;
  kind: PostKind;
  caption: string;
  username: string;
}

export interface Message {
  id: number;
  sender_id: number;
  text: string;
  image: string;
  shared_post_id: number | null;
  sticker?: string;
  deleted: boolean;
  read_at: string | null;
  created_at: string;
  username?: string;
  reactions: Reaction[];
  sharedPost?: SharedPost | null;
}

export interface Conversation {
  id: number;
  streak?: number;
  user: User;
  online: boolean;
  lastText: string | null;
  lastAt: string | null;
  unread: number;
}

export interface Note {
  id: number;
  text: string;
  created_at: string;
  user_id: number;
  username: string;
  avatar: string;
}

/* ===== Bildirishnomalar ===== */

export interface Notification {
  id: number;
  type: string;
  text: string;
  read: boolean;
  post_id: number | null;
  created_at: string;
  actor_id: number;
  username: string;
  avatar: string;
}

/* ===== Real-time eventlar ===== */

export interface MessageEventData {
  conversationId: number;
  message: Message;
  from: { id: number; username: string; name: string; avatar: string };
}

export interface ReactionEventData {
  conversationId: number;
  messageId: number;
  reactions: Reaction[];
}

export interface MessageUpdateEventData {
  conversationId: number;
  messageId: number;
  deleted: boolean;
}

export interface NotificationEventData {
  type: string;
  text: string;
  postId: number | null;
}

export type RealtimeEvent =
  | { type: 'message'; data: MessageEventData }
  | { type: 'reaction'; data: ReactionEventData }
  | { type: 'message-update'; data: MessageUpdateEventData }
  | { type: 'notification'; data: NotificationEventData };

/* ===== UI ===== */

export type ProfileTab = 'posts' | 'reels' | 'saved';
export type ConnectionsType = 'followers' | 'following';
