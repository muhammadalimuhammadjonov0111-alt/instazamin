/**
 * Test / demo ma'lumotlari va UI konstantalari.
 * Haqiqiy kontent API orqali keladi; bu fayl filtrlar, tezkor reaksiyalar,
 * musiqa nomlari va backendga ulanmasdan UI sinash uchun demo profillarni saqlaydi.
 */
import type { Conversation, Note, Post, StoryGroup, User } from '../types';

const avatar = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=200&h=200&q=70`;
const photo = (id: string, w = 1080) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ===== UI konstantalari ===== */

export interface FilterOption {
  name: string;
  css: string;
}

/** Instagram uslubidagi rasm filtrlari. */
export const POST_FILTERS: FilterOption[] = [
  { name: 'Normal', css: 'none' },
  { name: 'Clarendon', css: 'contrast(1.2) saturate(1.35) brightness(1.05)' },
  { name: 'Gingham', css: 'brightness(1.08) hue-rotate(-8deg) contrast(0.92) saturate(0.9)' },
  { name: 'Moon', css: 'grayscale(1) contrast(1.25) brightness(1.02)' },
  { name: 'Lark', css: 'contrast(0.92) brightness(1.08) saturate(1.12) sepia(0.18)' },
];

/** Story ichidagi tezkor emoji reaksiyalar. */
export const QUICK_REACTIONS = ['🔥', '😍', '😂', '👏'];

/** Reels uchun musiqa nomlari (diskdagi yozuv). */
export const MUSIC_TRACKS = [
  "Sevinch Mo'minova - Yulduz",
  'Uzmir & Miro - Dilorom',
  'Shoxrux - Qalbim',
  'Munisa Rizayeva - Sevgingni',
];

/* ===== Demo (mock) profillar - server/seed-data.js bilan bir xil ruhda ===== */

export const demoUsers: User[] = [
  { id: 1, username: 'tashkent_vibe', name: 'Toshkent Vibe', bio: 'Poytaxtning eng chiroyli joylari 📍', avatar: avatar('1494790108377-be9c29b29330'), is_verified: true },
  { id: 2, username: 'sardor.dev', name: 'Sardor Rahimov', bio: 'Frontend dasturchi • React + TS 💻', avatar: avatar('1535713875002-d1d0cf377fde'), is_verified: true },
  { id: 3, username: 'madina_travel', name: 'Madina Karimova', bio: 'Sayohatchi ✈️ 24 mamlakat', avatar: avatar('1529626455594-4ff0802cfb7e'), is_verified: true },
  { id: 4, username: 'samarkand_uz', name: 'Samarqand UZ', bio: 'Registon • Samarqand 🇺🇿', avatar: avatar('1506794778202-cad84cf45f1d'), is_verified: true },
  { id: 5, username: 'uzb_cars', name: 'UZB Cars', bio: 'Avto yangiliklar 🚗', avatar: avatar('1507003211169-0a1dd7228f2d'), is_verified: false },
];

export const demoPosts: Post[] = [
  {
    id: 101,
    kind: 'post',
    caption: "Chorvoqdagi quyosh chiqishi - so'z bilan aytib bo'lmaydi 🌅",
    location: 'Chorvoq, Toshkent viloyati',
    created_at: '2026-12-20 08:00:00',
    archived: false,
    user_id: 3,
    username: 'madina_travel',
    name: 'Madina Karimova',
    avatar: avatar('1529626455594-4ff0802cfb7e'),
    likes: 128,
    comments: 2,
    liked: false,
    saved: false,
    media: [{ url: photo('1501785888041-af3ef285b470'), type: 'image' }],
    recentComments: [
      { id: 1, username: 'tashkent_vibe', text: "Zo'r kadr! 🔥" },
      { id: 2, username: 'sardor.dev', text: 'Qaysi joyda olingan? 📍' },
    ],
  },
];

export const demoStories: StoryGroup[] = [
  {
    user: demoUsers[0],
    stories: [{ id: 1, image: photo('1444723121867-7a241cacace9', 720), text: 'Bugun Toshkentda ☀️', created_at: '2026-12-20 08:00:00', seen: false }],
  },
];

export const demoNotes: Note[] = [
  { id: 1, text: 'Bugun yangi joy ochdik! 📍', created_at: '2026-12-20 08:00:00', user_id: 1, username: 'tashkent_vibe', avatar: avatar('1494790108377-be9c29b29330') },
];

export const demoConversations: Conversation[] = [
  {
    id: 1,
    user: demoUsers[0],
    online: true,
    lastText: 'Kelishdik! 18:00 da ✅',
    lastAt: '2026-12-20 08:00:00',
    unread: 2,
  },
];
