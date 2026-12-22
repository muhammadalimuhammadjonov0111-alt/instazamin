# InstaZamin 📱

Instagram-ga o'xshash ijtimoiy tarmoq. O'zbek tilida, real-time chat bilan.

**Texnologiyalar:** React 19 + TypeScript + Vite (frontend) · Node.js + Express (backend) · SQLite · SSE (real-time)

## Ishga tushirish

```bash
npm install
npm run build     # frontendni qurish
npm start         # http://localhost:3000
```

**Demo akkaunt:** `zamin_demo` / `demo1234` (yoki kirish sahifasidagi "Demo hisob bilan kirish" tugmasi).
Baza bo'sh bo'lsa, server o'zi 10 ta o'zbekcha demo profil, postlar, izohlar, stories, highlights va 5 ta suhbatni yuklaydi.

Rivojlanish rejimi (dev):
```bash
npm run server    # backend: http://localhost:3000
npm run dev       # frontend: http://localhost:5173 (API 3000 portga proxy qilinadi)
```

Boshqa port: `PORT=4000 npm start` (Windows: `set PORT=4000 && npm start`)

> Sxema o'zgarganda `data/instazamin.db*` fayllarini o'chirib qayta ishga tushiring (demo olam qayta yuklanadi).

## Funksiyalar

- **Dizayn:** 3 ustunli layout (240px sidebar · 600px lenta · 320px o'ng panel), mobil uchun pastki navigatsiya, qorong'u/yorug' rejim
- **Auth:** ro'yxatdan o'tish, kirish, chiqish, parolni tiklash, parolni o'zgartirish, demo hisob
- **Postlar:** rasm, karusel (10 tagacha media), video, Reels; like, izoh, saqlash, ulashish
- **Stories:** 24 soatlik hikoyalar, progress bar, pauza, oldinga/orqaga, tezkor emoji reaksiyalar, like va javob
- **Create modal:** Instagram filtrlari (Normal, Vintage, B&W, Warm, Cool), izoh, joylashuv; yangi post darhol lentaning tepasida
- **Qidiruv:** odamlarni username/ism/bio bo'yicha izlash, oxirgi qidiruvlar, Explore
- **Direct:** split-layout, real-time chat, online holat, rasm, post ulashish, emoji reaksiya, xabarni o'chirish, Notes, demo profillardan avtomatik javob
- **Profil:** Verified belgisi, ism, bio, veb-sayt, Highlights, statistika, kuzatuvchilar ro'yxati, follow/unfollow, tablar (Postlar/Reels/Saqlangan)
- **Boshqa:** bildirishnomalar, arxiv

## Loyiha tuzilishi

```
├── index.html                # Vite kirish nuqtasi
├── vite.config.mts
├── tsconfig.json
├── server/                   # Backend (Express)
│   ├── index.js              # Serverni ishga tushirish
│   ├── db.js                 # SQLite jadvallar
│   ├── auth.js               # Parol hash, sessiya tokenlari
│   ├── sse.js                # Real-time eventlar (SSE)
│   ├── helpers.js            # Media saqlash, postlar so'rovi, bildirishnoma
│   └── routes/               # API yo'llari
│       ├── auth.js
│       ├── users.js
│       ├── posts.js
│       ├── comments.js
│       ├── stories.js
│       ├── chat.js
│       ├── notes.js
│       └── notifications.js
├── src/                      # Frontend (React + TypeScript)
│   ├── main.tsx
│   ├── App.tsx               # Faqat routing va asosiy tuzilma
│   ├── api/client.ts         # API so'rov yordamchisi
│   ├── context/              # Auth, Toast, Realtime contextlari
│   ├── lib/                  # Formatlash, media siqish
│   ├── types/index.ts        # Barcha TypeScript turlari
│   ├── data/mockData.ts      # Test/demo ma'lumotlar
│   ├── components/           # Kichik UI elementlar
│   │   ├── Sidebar.tsx
│   │   ├── BottomNav.tsx
│   │   ├── Avatar.tsx
│   │   ├── Icon.tsx
│   │   ├── Modal.tsx
│   │   ├── Toast.tsx
│   │   ├── PostCard.tsx
│   │   ├── PostModal.tsx
│   │   ├── ShareModal.tsx
│   │   ├── CommentsSection.tsx
│   │   ├── StoriesBar.tsx
│   │   ├── StoryViewer.tsx
│   │   ├── StoryCreator.tsx
│   │   ├── MediaPicker.tsx
│   │   ├── UserRow.tsx
│   │   ├── NotesRow.tsx
│   │   ├── NoteEditorModal.tsx
│   │   ├── ConnectionsModal.tsx
│   │   ├── EditProfileModal.tsx
│   │   ├── ChatMessage.tsx
│   │   └── EmojiPicker.tsx
│   ├── pages/                # Har bir sahifa alohida faylda
│   │   ├── Auth.tsx
│   │   ├── Home.tsx
│   │   ├── Explore.tsx
│   │   ├── Reels.tsx
│   │   ├── Create.tsx
│   │   ├── Direct.tsx
│   │   ├── Chat.tsx
│   │   ├── Profile.tsx
│   │   ├── Activity.tsx
│   │   ├── Settings.tsx
│   │   └── PostPage.tsx
│   └── styles/               # Har bir komponent/sahifa uchun alohida CSS
│       ├── global.css
│       ├── app.css
│       ├── layout.css
│       ├── avatar.css
│       ├── auth.css
│       ├── home.css
│       ├── stories.css
│       ├── post.css
│       ├── comments.css
│       ├── explore.css
│       ├── media-picker.css
│       ├── create.css
│       ├── reels.css
│       ├── direct.css
│       ├── chat.css
│       ├── profile.css
│       ├── activity.css
│       ├── settings.css
│       ├── userrow.css
│       ├── share.css
│       ├── modal.css
│       └── toast.css
├── uploads/                  # Yuklangan media fayllar
└── data/                     # instazamin.db (SQLite)
```

## API (qisqacha)

- **Auth:** `POST /api/register`, `/api/login`, `/api/logout`, `GET/PUT /api/me`, `PUT /api/me/password`
- **Users:** `GET /api/users/:username`, `/api/users/:username/posts?tab=posts|reels|saved`, `/api/users/:id/followers`, `/api/users/:id/following`, `POST /api/users/:id/follow`, `GET /api/search?q=`, `GET /api/suggested`
- **Posts:** `POST /api/posts`, `GET /api/feed`, `/api/explore`, `/api/reels`, `/api/posts/:id`, `POST /api/posts/:id/like|save|archive`, `DELETE /api/posts/:id`, `GET /api/archive`
- **Comments:** `GET/POST /api/posts/:id/comments`, `DELETE /api/comments/:id`, `POST /api/comments/:id/like`
- **Stories:** `POST/GET /api/stories`, `POST /api/stories/:id/view|like|reply`, `DELETE /api/stories/:id`
- **Chat:** `GET /api/conversations`, `POST /api/conversations/with/:userId`, `GET/POST /api/conversations/:id/messages`, `POST /api/conversations/:id/read`, `POST /api/messages/:id/react`, `DELETE /api/messages/:id`
- **Notes:** `GET/POST /api/notes`, `DELETE /api/notes/:id`
- **Notifications:** `GET /api/notifications`, `POST /api/notifications/read`
- **Real-time:** `GET /api/events` (SSE)

## Keyingi bosqichlar

- Highlights va Close Friends
- Maxfiy akkaunt + so'rovlar, bloklash
- Ovozli xabarlar va qo'ng'iroqlar (WebRTC)
- Filtr/crop, odamlarni belgilash (tag), kolleksiyalar
- Push-bildirishnomalar, PWA
- Internetga joylashtirish (deploy) + HTTPS
