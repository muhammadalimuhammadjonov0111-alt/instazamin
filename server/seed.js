/**
 * Demo ma'lumotlar: haqiqiy o'zbekcha profillar (bot emas).
 * Baza bo'sh bo'lganda server ishga tushganda avtomatik yuklanadi.
 * Demo hisob: zamin_demo / demo1234
 *
 * Idempotent: baza bo'sh bo'lmasa hech narsa qilmaydi.
 */
const db = require('./db');
const { hashPassword } = require('./auth');
const data = require('./seed-data');

const DEMO_USERNAME = 'zamin_demo';
const DEMO_PASSWORD = 'demo1234';
const DEMO_AVATAR = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&h=200&q=70';

function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '1qa2ws3ed4rf5tg000999';
const ADMIN_AVATAR =
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&h=200&q=70';

/** Admin hisobni kafolatlaydi (parol faqat birinchi yaratishda o'rnatiladi). */
function ensureAdmin() {
  let admin = db.prepare('SELECT * FROM users WHERE username = ?').get(ADMIN_USERNAME);
  if (!admin) {
    const info = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, name, bio, avatar, is_verified, is_admin, is_premium)
         VALUES (?, ?, ?, ?, ?, ?, 1, 1, 1)`
      )
      .run(
        ADMIN_USERNAME,
        'admin@instazamin.uz',
        hashPassword(ADMIN_PASSWORD),
        'InstaZamin Admin',
        'Platforma administratori',
        ADMIN_AVATAR
      );
    admin = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  } else {
    db.prepare('UPDATE users SET is_admin = 1, is_verified = 1 WHERE id = ?').run(admin.id);
    admin = db.prepare('SELECT * FROM users WHERE id = ?').get(admin.id);
  }
  // Admin butun lentani ko'rishi uchun hamma profilni kuzatadi (idempotent).
  const follow = db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)');
  for (const row of db.prepare('SELECT id FROM users WHERE id != ?').all(admin.id)) follow.run(admin.id, row.id);
  return admin;
}

/** Demo hisobni kafolatlaydi va qaytaradi (har chaqiruvda xavfsiz). */
function ensureDemoUser() {
  let demo = db.prepare('SELECT * FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (!demo) {
    const info = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, name, bio, avatar, is_verified, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, 1, 1)`
      )
      .run(
        DEMO_USERNAME,
        `${DEMO_USERNAME}@instazamin.uz`,
        hashPassword(DEMO_PASSWORD),
        'Zamin',
        'InstaZamin demo akkaunti 🇺🇿',
        DEMO_AVATAR
      );
    demo = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  }
  return demo;
}

function seedDemo() {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (existing > 0) return ensureDemoUser();

  const ids = new Map();
  const passwordHash = hashPassword(DEMO_PASSWORD);

  const insertUser = db.prepare(
    `INSERT INTO users (username, email, password_hash, name, bio, website, avatar, is_verified, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  for (const u of data.demoUsers) {
    const info = insertUser.run(
      u.username,
      `${u.username}@instazamin.uz`,
      passwordHash,
      u.name,
      u.bio,
      u.website || '',
      u.avatar,
      u.verified ? 1 : 0
    );
    ids.set(u.username, Number(info.lastInsertRowid));
  }

  const followStmt = db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)');
  // Tabiiy tarmoq: demo hamma joyni emas, tanlangan odamlarni kuzatadi,
  // qolganlar esa demo'ni va bir-birini kuzatadi - tavsiyalar bo'sh qolmasin.
  const demoFollows = ['dilshod_chef', 'bukhara_art', 'nilufar_style', 'it_park_uz', 'fergana_nature'];
  const demoId0 = ids.get(DEMO_USERNAME);
  for (const username of demoFollows) followStmt.run(demoId0, ids.get(username));
  for (const a of ids.values()) {
    if (a === demoId0) continue;
    followStmt.run(a, demoId0);
    const others = [...ids.values()].filter((b) => b !== a && b !== demoId0);
    // har bir profil 2-3 kishini kuzatadi
    others.slice(0, (a % 3) + 2).forEach((b) => followStmt.run(a, b));
  }

  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, kind, image, caption, location) VALUES (?, ?, ?, ?, ?)'
  );
  const insertMedia = db.prepare('INSERT INTO post_media (post_id, url, type, position) VALUES (?, ?, ?, ?)');
  const insertLike = db.prepare('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)');
  const insertComment = db.prepare('INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)');

  for (const p of data.demoPosts) {
    const authorId = ids.get(p.user);
    const info = insertPost.run(authorId, p.kind, p.media[0].url, p.caption, p.location || '');
    const postId = Number(info.lastInsertRowid);
    p.media.forEach((m, i) => insertMedia.run(postId, m.url, m.type, i));
    for (const uid of ids.values()) {
      if (uid !== authorId) insertLike.run(uid, postId);
    }
    for (const c of p.comments || []) {
      insertComment.run(postId, ids.get(c.user), c.text);
    }
  }

  const insertStory = db.prepare('INSERT INTO stories (user_id, image, text) VALUES (?, ?, ?)');
  for (const s of data.demoStories) insertStory.run(ids.get(s.user), s.image, s.text || '');

  const insertHighlight = db.prepare('INSERT INTO highlights (user_id, title, image) VALUES (?, ?, ?)');
  for (const h of data.demoHighlights) insertHighlight.run(ids.get(h.user), h.title, h.image);

  const insertNote = db.prepare('INSERT INTO notes (user_id, text) VALUES (?, ?)');
  for (const n of data.demoNotes) insertNote.run(ids.get(n.user), n.text);

  const demoId = ids.get(DEMO_USERNAME);
  const insertConv = db.prepare('INSERT INTO conversations (user1, user2) VALUES (?, ?)');
  const insertMsg = db.prepare(
    'INSERT INTO messages (conversation_id, sender_id, text, read_at) VALUES (?, ?, ?, ?)'
  );
  for (const conv of data.demoConversations) {
    const otherId = ids.get(conv.with);
    const convId = Number(insertConv.run(Math.min(demoId, otherId), Math.max(demoId, otherId)).lastInsertRowid);
    let unreadLeft = conv.unread || 0;
    for (let i = conv.messages.length - 1; i >= 0; i--) {
      const m = conv.messages[i];
      const fromThem = m.from === 'them';
      const leaveUnread = fromThem && unreadLeft > 0;
      if (leaveUnread) unreadLeft--;
      insertMsg.run(convId, fromThem ? otherId : demoId, m.text, leaveUnread ? null : nowSql());
    }
  }

  console.log(`Demo ma'lumotlar yuklandi: ${ids.size} profil (${DEMO_USERNAME} / ${DEMO_PASSWORD})`);
  seedNotifications();
  seedReports();
  seedGalleries();
  spreadDemoDates();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(demoId);
}

/** Demo bildirishnomalar: Bugun / Shu hafta / Avvalroq guruhlari ko'rinishi uchun. */
const DEMO_NOTIFICATIONS = [
  { actor: 'tashkent_vibe', type: 'like', text: 'tashkent_vibe postingizni yoqtirdi', ago: 8 * 60 * 1000 },
  { actor: 'madina_travel', type: 'comment', text: 'madina_travel izoh qoldirdi: "Rasm juda chiroyli!"', ago: 42 * 60 * 1000 },
  { actor: 'sardor.dev', type: 'follow', text: 'sardor.dev sizni kuzatishni boshladi', ago: 2 * 60 * 60 * 1000 },
  { actor: 'dilshod_chef', type: 'like', text: 'dilshod_chef postingizni yoqtirdi', ago: 26 * 60 * 60 * 1000 },
  { actor: 'bukhara_art', type: 'comment', text: 'bukhara_art izoh qoldirdi: "Zo\'r joy!"', ago: 3 * 24 * 60 * 60 * 1000 },
  { actor: 'it_park_uz', type: 'follow', text: 'it_park_uz sizni kuzatishni boshladi', ago: 5 * 24 * 60 * 60 * 1000 },
  { actor: 'samarkand_uz', type: 'like', text: 'samarkand_uz postingizni yoqtirdi', ago: 9 * 24 * 60 * 60 * 1000 },
  { actor: 'uzb_cars', type: 'follow', text: 'uzb_cars sizni kuzatishni boshladi', ago: 14 * 24 * 60 * 60 * 1000 },
];

/** Profil galereyalari to'liq ko'rinishi uchun har bir profilga kamida 6 ta post. */
const GALLERY_CAPTIONS = [
  "Yana bir go'zal lahza",
  'Bugungi kayfiyat',
  "Toshkentdan salom",
  'Kuzgi ranglar',
  "Do'stlar bilan kun",
  'Yangi hikoya',
];

function seedGalleries() {
  const users = db.prepare('SELECT id FROM users').all();
  const countPosts = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ?');
  const ownPosts = db.prepare(
    'SELECT id, image, caption, location FROM posts WHERE user_id = ? ORDER BY id'
  );
  const postMedia = db.prepare('SELECT url, type, position FROM post_media WHERE post_id = ? ORDER BY position');
  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, kind, image, caption, location) VALUES (?, ?, ?, ?, ?)'
  );
  const insertMedia = db.prepare(
    'INSERT INTO post_media (post_id, url, type, position) VALUES (?, ?, ?, ?)'
  );

  const globalSources = db
    .prepare(
      "SELECT p.id, p.image, p.caption, p.location FROM posts p WHERE (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) = 'image' ORDER BY p.id"
    )
    .all();
  for (const u of users) {
    const own = ownPosts.all(u.id);
    const sources = own.length ? own : globalSources;
    if (!sources.length || !globalSources.length) continue;
    let n = countPosts.get(u.id).n;
    let i = 0;
    while (n < 6) {
      const src = globalSources[(i + u.id) % globalSources.length] ?? sources[i % sources.length];
      const info = insertPost.run(
        u.id,
        'post',
        src.image,
        `${GALLERY_CAPTIONS[i % GALLERY_CAPTIONS.length]}`,
        src.location || ''
      );
      const newId = Number(info.lastInsertRowid);
      for (const m of postMedia.all(src.id)) insertMedia.run(newId, m.url, m.type, m.position);
      i++;
      n++;
    }
  }

  // Demo va admin hisoblari uchun Reels va Saqlanganlar ham to'liq bo'lsin.
  const fillExtras = (userId) => {
    const reelCount = db
      .prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND kind = 'reel'")
      .get(userId).n;
    const template = db.prepare('SELECT id, image FROM posts WHERE user_id = ? ORDER BY id LIMIT 1').get(userId);
    if (template && reelCount < 6) {
      for (let i = reelCount; i < 6; i++) {
        const info = insertPost.run(userId, 'reel', template.image, `Kun lahzalari ${i + 1}`, 'Toshkent');
        const newId = Number(info.lastInsertRowid);
        for (const m of postMedia.all(template.id)) insertMedia.run(newId, m.url, m.type, m.position);
      }
    }
    const saved = db.prepare('SELECT COUNT(*) AS n FROM saves WHERE user_id = ?').get(userId).n;
    if (saved < 6) {
      const others = db.prepare('SELECT id FROM posts WHERE user_id != ? ORDER BY id DESC LIMIT 9').all(userId);
      const save = db.prepare('INSERT OR IGNORE INTO saves (user_id, post_id) VALUES (?, ?)');
      for (const p of others) save.run(userId, p.id);
    }
  };
  const demo = db.prepare('SELECT id FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (demo) fillExtras(demo.id);
  for (const a of db.prepare('SELECT id FROM users WHERE is_admin = 1').all()) fillExtras(a.id);
}

function seedNotifications() {
  const demo = db.prepare('SELECT id FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (!demo) return;
  if (db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?').get(demo.id).n > 0) return;
  const findUser = db.prepare('SELECT id FROM users WHERE username = ?');
  const insert = db.prepare(
    'INSERT INTO notifications (user_id, actor_id, type, text, post_id, read, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?)'
  );
  DEMO_NOTIFICATIONS.forEach((n, i) => {
    const actor = findUser.get(n.actor);
    if (!actor) return;
    const at = new Date(Date.now() - n.ago).toISOString().slice(0, 19).replace('T', ' ');
    insert.run(demo.id, actor.id, n.type, n.text, i > 3 ? 1 : 0, at);
  });
}

/** Demo shikoyatlar - admin panelidagi "Shikoyatlar" bo'limi tirik ko'rinishi uchun. */
function seedReports() {
  if (db.prepare('SELECT COUNT(*) AS n FROM reports').get().n > 0) return;
  const posts = db.prepare('SELECT id, user_id FROM posts ORDER BY id LIMIT 8').all();
  const users = db.prepare('SELECT id, is_admin FROM users').all();
  if (!posts.length || !users.length) return;
  const reasons = ['Spam yoki reklama', 'Haqoratli kontent', "Noto'g'ri ma'lumot", 'Boshqa sabab'];
  const insert = db.prepare('INSERT INTO reports (post_id, reporter_id, reason) VALUES (?, ?, ?)');
  posts.slice(0, 4).forEach((post, i) => {
    const reporter = users.find((u) => u.id !== post.user_id && !u.is_admin) || users.find((u) => u.id !== post.user_id);
    if (reporter) insert.run(post.id, reporter.id, reasons[i % reasons.length]);
  });
}

/** Postlarni oxirgi haftaga taqsimlaydi - dashboard grafigi jonli ko'rinadi. */
function spreadDemoDates() {
  const posts = db.prepare('SELECT id FROM posts ORDER BY id').all();
  const upd = db.prepare("UPDATE posts SET created_at = datetime('now', ?) WHERE id = ?");
  posts.forEach((post, i) => upd.run(`-${Math.round(((posts.length - i) / posts.length) * 6 * 24)} hours`, post.id));
}

/** Har bir suhbatda kamida 6 ta xabar bo'lishi uchun qo'shimcha yozishmalar. */
const CHAT_EXTRAS = {
  'sardor.dev': [
    { from: 'them', text: "Kodni ko'rib chiqdim - zo'r ishlagan!" },
    { from: 'me', text: 'Rahmat! Ertaga deploy qilamizmi?' },
    { from: 'them', text: 'Ha, ertalab 10:00 da boshlaymiz' },
  ],
  'tashkent_vibe': [
    { from: 'me', text: 'Rooftop hali ochiqmi?' },
    { from: 'them', text: 'Ha, kechqurun 18:00 da uchrashamizmi?' },
  ],
  'dilshod_chef': [
    { from: 'them', text: 'Osh juda mazali bo\'ldi, rahmat!' },
    { from: 'me', text: 'Retseptni yuboring iltimos' },
    { from: 'them', text: 'Albatta, hozir yozib beraman' },
    { from: 'me', text: 'Rahmat, kutaman!' },
  ],
  'uzb_cars': [
    { from: 'them', text: "Test-drive videoni ko'rdingizmi?" },
    { from: 'me', text: "Ha, juda zo'r chiqdi! Narxlari qanday?" },
    { from: 'them', text: 'Hozircha oldindan buyurtma - batafsil yuboraman.' },
  ],
  'madina_travel': [
    { from: 'them', text: 'Samarqanddagi joylar hali ham esimda' },
    { from: 'me', text: 'Keyingi safar birga boramizmi?' },
  ],
};

function topUpConversations() {
  const demo = db.prepare('SELECT id FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (!demo) return;
  const ins = db.prepare('INSERT INTO messages (conversation_id, sender_id, text, read_at) VALUES (?, ?, ?, ?)');
  for (const [username, extras] of Object.entries(CHAT_EXTRAS)) {
    const other = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (!other) continue;
    const conv = db
      .prepare(
        'SELECT id FROM conversations WHERE (user1 = ? AND user2 = ?) OR (user1 = ? AND user2 = ?)'
      )
      .get(demo.id, other.id, other.id, demo.id);
    if (!conv) continue;
    const n = db.prepare('SELECT COUNT(*) AS n FROM messages WHERE conversation_id = ?').get(conv.id).n;
    if (n >= 6) continue;
    for (const m of extras.slice(0, Math.max(0, 6 - n))) {
      ins.run(conv.id, m.from === 'them' ? other.id : demo.id, m.text, nowSql());
    }
  }
}

module.exports = {
  seedDemo,
  seedNotifications,
  seedReports,
  spreadDemoDates,
  topUpConversations,
  seedGalleries,
  ensureAdmin,
  ADMIN_USERNAME,
  ADMIN_PASSWORD,
  DEMO_USERNAME,
  DEMO_PASSWORD,
};
