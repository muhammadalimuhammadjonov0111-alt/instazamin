const express = require('express');
const db = require('../db');
const { authMiddleware, hashPassword } = require('../auth');
const { notify, userStats, saveMedia, saveImage, getPostById } = require('../helpers');
const { isCommentsDisabled, setSetting } = require('../settings');
const { seedDemo, ensureAdmin } = require('../seed');

const router = express.Router();

/** Zaxira/restore uchun jadvallar (sessiyalar kirmaydi). */
const BACKUP_TABLES = [
  'users',
  'follows',
  'posts',
  'post_media',
  'likes',
  'saves',
  'comments',
  'comment_likes',
  'stories',
  'story_views',
  'conversations',
  'messages',
  'message_reactions',
  'notes',
  'highlights',
  'notifications',
  'reports',
  'announcements',
  'settings',
  'tickets',
];

/** Premium imtiyozlari - bitta joyda (admin panel, premium sahifasi). */
const PREMIUM_BENEFITS = [
  { key: 'verified', title: 'Tasdiqlangan belgi', text: "Ism yonida ko'k tasdiq belgisi" },
  { key: 'frame', title: 'Premium ramka', text: 'Avatar atrofida oltin halqa' },
  { key: 'filters', title: 'Eksklyuziv filtrlar', text: "Post yaratishda qo'shimcha effektlar" },
  { key: 'fast', title: 'Tezkor yuklanish', text: 'Media birinchi navbatda ishlanadi' },
  { key: 'stats', title: 'Profil statistikasi', text: "Ko'rishlar va qamrov haqida ma'lumot" },
  { key: 'support', title: 'Ustuvor yordam', text: "Qo'llab-quvvatlashga birinchi navbatda javob" },
];

function adminOnly(req, res, next) {
  if (!req.user?.is_admin) return res.status(403).json({ error: "Bu bo'lim faqat admin uchun" });
  next();
}

const count = (sql, ...params) => db.prepare(sql).get(...params).n;

/** Foiz o'sish: (yangi - eski) / eski * 100. */
function growth(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

/** Premium holati va imtiyozlar ro'yxati. */
router.get('/premium', authMiddleware, (req, res) => {
  res.json({ premium: !!req.user.is_premium, benefits: PREMIUM_BENEFITS });
});

/* ══════════════════ DASHBOARD ══════════════════ */
router.get('/admin/dashboard', authMiddleware, adminOnly, (req, res) => {
  const totalUsers = count('SELECT COUNT(*) n FROM users');
  const totalPosts = count("SELECT COUNT(*) n FROM posts WHERE kind = 'post'");
  const totalReels = count("SELECT COUNT(*) n FROM posts WHERE kind = 'reel'");

  const activityOn = (dayExpr) =>
    count(`SELECT COUNT(*) n FROM posts WHERE date(created_at) = ${dayExpr}`) +
    count(`SELECT COUNT(*) n FROM comments WHERE date(created_at) = ${dayExpr}`) +
    count(`SELECT COUNT(*) n FROM messages WHERE date(created_at) = ${dayExpr}`) +
    count(`SELECT COUNT(*) n FROM users WHERE date(created_at) = ${dayExpr}`);
  const todayActivity = activityOn("date('now')");
  const yesterdayActivity = activityOn("date('now', '-1 day')");

  const weekCount = (sql) =>
    count(`${sql} AND created_at >= datetime('now', '-7 days')`);
  const prevWeekCount = (sql) =>
    count(`${sql} AND created_at >= datetime('now', '-14 days') AND created_at < datetime('now', '-7 days')`);

  const stats = [
    {
      key: 'users',
      label: 'Jami foydalanuvchilar',
      value: totalUsers,
      growth: growth(weekCount('SELECT COUNT(*) n FROM users WHERE 1 = 1'), prevWeekCount('SELECT COUNT(*) n FROM users WHERE 1 = 1')),
    },
    {
      key: 'posts',
      label: 'Jami postlar',
      value: totalPosts,
      growth: growth(
        weekCount("SELECT COUNT(*) n FROM posts WHERE kind = 'post'"),
        prevWeekCount("SELECT COUNT(*) n FROM posts WHERE kind = 'post'")
      ),
    },
    {
      key: 'reels',
      label: 'Jami Reels',
      value: totalReels,
      growth: growth(
        weekCount("SELECT COUNT(*) n FROM posts WHERE kind = 'reel'"),
        prevWeekCount("SELECT COUNT(*) n FROM posts WHERE kind = 'reel'")
      ),
    },
    {
      key: 'activity',
      label: 'Bugungi faollik',
      value: todayActivity,
      growth: growth(todayActivity, yesterdayActivity),
    },
  ];

  // Haftalik faollik (oxirgi 7 kun) - postlar + izohlar + xabarlar
  const dayNames = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const value =
      count('SELECT COUNT(*) n FROM posts WHERE substr(created_at, 1, 10) = ?', key) +
      count('SELECT COUNT(*) n FROM comments WHERE substr(created_at, 1, 10) = ?', key) +
      count('SELECT COUNT(*) n FROM messages WHERE substr(created_at, 1, 10) = ?', key);
    days.push({ date: key, label: dayNames[d.getUTCDay()], value });
  }

  const recentUsers = db
    .prepare(
      'SELECT id, username, name, avatar, is_verified, is_premium, created_at FROM users ORDER BY id DESC LIMIT 6'
    )
    .all()
    .map((u) => ({ ...u, is_verified: !!u.is_verified, is_premium: !!u.is_premium }));

  res.json({ stats, days, recentUsers });
});

/* ══════════════════ FOYDALANUVCHILAR ══════════════════ */
router.get('/admin/users', authMiddleware, adminOnly, (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.bio, u.avatar, u.is_verified, u.is_premium, u.is_admin, u.is_banned, u.created_at,
              (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS followers,
              (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS posts
       FROM users u
       WHERE (? = '' OR u.username LIKE ? OR u.name LIKE ?)
       ORDER BY u.is_admin DESC, u.is_banned DESC, u.is_verified DESC, u.id ASC`
    )
    .all(q, `%${q}%`, `%${q}%`);
  res.json({
    users: rows.map((r) => ({
      ...r,
      is_verified: !!r.is_verified,
      is_premium: !!r.is_premium,
      is_admin: !!r.is_admin,
      is_banned: !!r.is_banned,
    })),
    stats: {
      total: count('SELECT COUNT(*) n FROM users'),
      verified: count('SELECT COUNT(*) n FROM users WHERE is_verified = 1'),
      premium: count('SELECT COUNT(*) n FROM users WHERE is_premium = 1'),
      banned: count('SELECT COUNT(*) n FROM users WHERE is_banned = 1'),
    },
  });
});

/** Tasdiqlangan belgisini berish / olib tashlash. */
router.post('/admin/users/:id/verify', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT id, username, is_verified FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const value = target.is_verified ? 0 : 1;
  db.prepare('UPDATE users SET is_verified = ? WHERE id = ?').run(value, id);
  if (value) notify(id, req.user.id, 'verified', `${req.user.username} sizga tasdiqlangan belgisini berdi`);
  res.json({ is_verified: !!value });
});

/** Premium obunani berish / olib tashlash. */
router.post('/admin/users/:id/premium', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT id, username, is_premium FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const value = target.is_premium ? 0 : 1;
  db.prepare('UPDATE users SET is_premium = ? WHERE id = ?').run(value, id);
  if (value) notify(id, req.user.id, 'premium', `${req.user.username} sizga Premium obuna berdi`);
  res.json({ is_premium: !!value });
});

/** Bloklash / faollashtirish. */
router.post('/admin/users/:id/ban', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT id, username, is_banned, is_admin FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  if (target.is_admin) return res.status(400).json({ error: "Adminni bloklab bo'lmaydi" });
  const value = target.is_banned ? 0 : 1;
  db.prepare('UPDATE users SET is_banned = ? WHERE id = ?').run(value, id);
  if (value) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  res.json({ is_banned: !!value });
});

/** Foydalanuvchini butunlay o'chirish (kontenti ham kaskad bilan o'chadi). */
router.delete('/admin/users/:id', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: "O'zingizni o'chira olmaysiz" });
  const target = db.prepare('SELECT id, is_admin FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  if (target.is_admin) return res.status(400).json({ error: "Adminni o'chirib bo'lmaydi" });
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

/* ══════════════════ KONTENT (POSTLAR / REELS) ══════════════════ */
router.get('/admin/posts', authMiddleware, adminOnly, (req, res) => {
  const q = String(req.query.q || '').trim();
  const kind = ['post', 'reel'].includes(String(req.query.kind)) ? String(req.query.kind) : '';
  const rows = db
    .prepare(
      `SELECT p.id, p.kind, p.caption, p.location, p.created_at, p.is_featured,
              u.id AS user_id, u.username, u.avatar,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments,
              (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
              (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE (? = '' OR p.kind = ?) AND (? = '' OR p.caption LIKE ? OR u.username LIKE ?)
       ORDER BY p.is_featured DESC, p.id DESC`
    )
    .all(kind, kind, q, `%${q}%`, `%${q}%`);
  res.json({
    posts: rows.map((r) => ({ ...r, is_featured: !!r.is_featured })),
    stats: {
      posts: count("SELECT COUNT(*) n FROM posts WHERE kind = 'post'"),
      reels: count("SELECT COUNT(*) n FROM posts WHERE kind = 'reel'"),
      featured: count('SELECT COUNT(*) n FROM posts WHERE is_featured = 1'),
    },
  });
});

/** Postni "Top / Tavsiya etilgan" qilish yoki olib tashlash. */
router.post('/admin/posts/:id/feature', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const post = db.prepare('SELECT id, is_featured FROM posts WHERE id = ?').get(id);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  const value = post.is_featured ? 0 : 1;
  db.prepare('UPDATE posts SET is_featured = ? WHERE id = ?').run(value, id);
  res.json({ is_featured: !!value });
});

router.delete('/admin/posts/:id', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(id);
  res.json({ ok: true });
});

/* ══════════════════ SHIKOYATLAR ══════════════════ */
router.get('/admin/reports', authMiddleware, adminOnly, (req, res) => {
  const status = ['open', 'resolved'].includes(String(req.query.status)) ? String(req.query.status) : '';
  const rows = db
    .prepare(
      `SELECT r.id, r.reason, r.status, r.created_at, r.resolved_at,
              u.username AS reporter, u.avatar AS reporter_avatar,
              p.id AS post_id, p.caption, p.kind, p.user_id AS author_id,
              (SELECT username FROM users WHERE id = p.user_id) AS author,
              (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
              (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM reports r
       LEFT JOIN posts p ON p.id = r.post_id
       LEFT JOIN users u ON u.id = r.reporter_id
       WHERE (? = '' OR r.status = ?)
       ORDER BY (r.status = 'open') DESC, r.id DESC`
    )
    .all(status, status);
  res.json({
    reports: rows,
    stats: {
      open: count("SELECT COUNT(*) n FROM reports WHERE status = 'open'"),
      resolved: count("SELECT COUNT(*) n FROM reports WHERE status = 'resolved'"),
    },
  });
});

/** Shikoyatni hal qilish: postni o'chirish yoki shikoyatni yopish. */
router.post('/admin/reports/:id/resolve', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
  if (!report) return res.status(404).json({ error: 'Shikoyat topilmadi' });
  const action = String(req.body?.action || 'close');
  if (action === 'delete' && report.post_id) db.prepare('DELETE FROM posts WHERE id = ?').run(report.post_id);
  db.prepare("UPDATE reports SET status = 'resolved', resolved_at = datetime('now') WHERE id = ?").run(id);
  if (report.post_id)
    db.prepare(
      "UPDATE reports SET status = 'resolved', resolved_at = datetime('now') WHERE post_id = ? AND status = 'open'"
    ).run(report.post_id);
  res.json({ ok: true, deleted: action === 'delete' });
});

/* ══════════════════ E'LONLAR ══════════════════ */
router.post('/admin/announce', authMiddleware, adminOnly, (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 300);
  if (!text) return res.status(400).json({ error: "Yangilik matni bo'sh bo'lmasligi kerak" });
  const recipients = db.prepare('SELECT id FROM users WHERE id != ?').all(req.user.id);
  const message = `Admin yangiligi: ${text}`;
  db.prepare('INSERT INTO announcements (admin_id, text, recipients) VALUES (?, ?, ?)').run(
    req.user.id,
    text,
    recipients.length
  );
  for (const r of recipients) notify(r.id, req.user.id, 'announcement', message);
  res.json({ sent: recipients.length });
});

router.get('/admin/announcements', authMiddleware, adminOnly, (req, res) => {
  const rows = db
    .prepare(
      `SELECT a.id, a.text, a.recipients, a.created_at, u.username
       FROM announcements a JOIN users u ON u.id = a.admin_id
       ORDER BY a.id DESC LIMIT 40`
    )
    .all();
  res.json({ announcements: rows });
});

/* ══════════════════ ANALITIKA ══════════════════ */
router.get('/admin/analytics', authMiddleware, adminOnly, (req, res) => {
  const topPosts = db
    .prepare(
      `SELECT p.id, p.caption, p.kind, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments,
        (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
        (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM posts p JOIN users u ON u.id = p.user_id
       ORDER BY likes DESC, p.id DESC LIMIT 5`
    )
    .all();

  const topUsers = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.avatar, u.is_verified, u.role, u.bonus_followers,
        (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) + u.bonus_followers AS followers
       FROM users u ORDER BY followers DESC, u.id ASC LIMIT 5`
    )
    .all()
    .map((u) => ({ ...u, is_verified: !!u.is_verified }));

  const dayNames = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({
      date: key,
      label: dayNames[d.getUTCDay()],
      posts: count('SELECT COUNT(*) n FROM posts WHERE substr(created_at, 1, 10) = ?', key),
      comments: count('SELECT COUNT(*) n FROM comments WHERE substr(created_at, 1, 10) = ?', key),
      users: count('SELECT COUNT(*) n FROM users WHERE substr(created_at, 1, 10) = ?', key),
    });
  }
  res.json({ topPosts, topUsers, days });
});

/* ══════════════════ FOYDALANUVCHI KUCHLARI ══════════════════ */
/** Sun'iy obunachilar qo'shish (bonus). */
router.post('/admin/users/:id/boost', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const raw = Number(req.body?.value ?? 0);
  if (!Number.isFinite(raw)) return res.status(400).json({ error: "Noto'g'ri qiymat" });
  const value = Math.max(0, Math.min(1000000, Math.round(raw)));
  db.prepare('UPDATE users SET bonus_followers = ? WHERE id = ?').run(value, id);
  res.json({ bonus_followers: value, stats: userStats(id) });
});

/** Admin tomonidan parolni tiklash. */
router.post('/admin/users/:id/password', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id))
    return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const password = String(req.body?.password || '');
  if (password.length < 6) return res.status(400).json({ error: "Parol kamida 6 belgi bo'lsin" });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  res.json({ ok: true });
});

/** Admin tomonidan profil ma'lumotlarini tahrirlash. */
router.put('/admin/users/:id/profile', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const { username, name, bio } = req.body || {};
  let newUsername = target.username;
  if (username && username !== target.username) {
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username))
      return res.status(400).json({ error: 'Username 3-20 belgi: harflar, raqamlar, _ yoki .' });
    const taken = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, id);
    if (taken) return res.status(409).json({ error: 'Bu username band' });
    newUsername = username;
  }
  const newName = typeof name === 'string' ? name.slice(0, 60) : target.name;
  const newBio = typeof bio === 'string' ? bio.slice(0, 200) : target.bio;
  db.prepare('UPDATE users SET username = ?, name = ?, bio = ? WHERE id = ?').run(newUsername, newName, newBio, id);
  res.json({ user: { id, username: newUsername, name: newName, bio: newBio } });
});

/** Soya-blok: postlar Explore'da ko'rinmaydi. */
router.post('/admin/users/:id/shadowban', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT id, is_shadowbanned, is_admin FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  if (target.is_admin) return res.status(400).json({ error: "Adminni soya-bloklab bo'lmaydi" });
  const value = target.is_shadowbanned ? 0 : 1;
  db.prepare('UPDATE users SET is_shadowbanned = ? WHERE id = ?').run(value, id);
  res.json({ is_shadowbanned: !!value });
});

/** Nishon / rol berish: vip, creator, moderator. */
router.post('/admin/users/:id/role', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id))
    return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const role = ['', 'vip', 'creator', 'moderator'].includes(req.body?.role) ? req.body.role : '';
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  res.json({ role });
});

/* ══════════════════ RASMIY / REKLAMA POST ══════════════════ */
router.post('/admin/sponsor-post', authMiddleware, adminOnly, (req, res) => {
  const { media, caption, location, kind, sponsored } = req.body || {};
  if (!media) return res.status(400).json({ error: 'Rasm yoki video kerak' });
  let url = '';
  let type = 'image';
  if (/^https?:\/\//.test(String(media))) {
    url = String(media);
    type = /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url) ? 'video' : 'image';
  } else {
    const saved = saveMedia(String(media));
    if (saved === 'TOO_BIG') return res.status(413).json({ error: 'Fayl juda katta (15MB gacha)' });
    if (!saved) return res.status(400).json({ error: "Media noto'g'ri" });
    url = saved.url;
    type = saved.type;
  }
  const info = db
    .prepare(
      'INSERT INTO posts (user_id, kind, image, caption, location, is_sponsored) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.user.id,
      kind === 'reel' ? 'reel' : 'post',
      url,
      String(caption || '').slice(0, 2200),
      String(location || '').slice(0, 100),
      sponsored ? 1 : 0
    );
  const postId = Number(info.lastInsertRowid);
  db.prepare('INSERT INTO post_media (post_id, url, type, position) VALUES (?, ?, ?, 0)').run(postId, url, type);
  res.json({ post: getPostById(postId, req.user.id) });
});

router.post('/admin/sponsor-story', authMiddleware, adminOnly, (req, res) => {
  const { image, text } = req.body || {};
  if (!image) return res.status(400).json({ error: 'Rasm kerak' });
  let url = '';
  if (/^https?:\/\//.test(String(image))) url = String(image);
  else {
    const saved = saveImage(String(image));
    if (saved === 'TOO_BIG') return res.status(413).json({ error: 'Rasm juda katta (15MB gacha)' });
    if (!saved) return res.status(400).json({ error: "Rasm noto'g'ri" });
    url = saved;
  }
  const info = db
    .prepare('INSERT INTO stories (user_id, image, text) VALUES (?, ?, ?)')
    .run(req.user.id, url, String(text || '').slice(0, 200));
  res.json({ id: Number(info.lastInsertRowid) });
});

/* ══════════════════ IZOHLAR NAZORATI ══════════════════ */
router.get('/admin/comments', authMiddleware, adminOnly, (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = db
    .prepare(
      `SELECT c.id, c.text, c.created_at, u.username, u.avatar, p.id AS post_id, p.kind,
        (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
        (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM comments c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN posts p ON p.id = c.post_id
       WHERE (? = '' OR c.text LIKE ? OR u.username LIKE ?)
       ORDER BY c.id DESC LIMIT 100`
    )
    .all(q, `%${q}%`, `%${q}%`);
  res.json({ comments: rows, commentsDisabled: isCommentsDisabled() });
});

router.delete('/admin/comments/:id', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM comments WHERE id = ?').get(id))
    return res.status(404).json({ error: 'Izoh topilmadi' });
  db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  res.json({ ok: true });
});

router.post('/admin/comments-toggle', authMiddleware, adminOnly, (req, res) => {
  const disabled = !!req.body?.disabled;
  setSetting('comments_disabled', disabled ? '1' : '0');
  res.json({ disabled });
});

/* ══════════════════ MUROJAATLAR ══════════════════ */
router.get('/admin/support', authMiddleware, adminOnly, (req, res) => {
  const rows = db
    .prepare(
      `SELECT t.id, t.subject, t.text, t.status, t.admin_reply, t.created_at, t.answered_at,
        u.username, u.avatar
       FROM tickets t JOIN users u ON u.id = t.user_id
       ORDER BY (t.status = 'open') DESC, t.id DESC LIMIT 80`
    )
    .all();
  res.json({
    tickets: rows,
    stats: {
      open: count("SELECT COUNT(*) n FROM tickets WHERE status = 'open'"),
      answered: count("SELECT COUNT(*) n FROM tickets WHERE status = 'answered'"),
    },
  });
});

router.post('/admin/support/:id/reply', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const text = String(req.body?.text || '').trim().slice(0, 2000);
  if (!text) return res.status(400).json({ error: 'Javob matni kerak' });
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
  if (!ticket) return res.status(404).json({ error: 'Murojaat topilmadi' });
  db.prepare(
    "UPDATE tickets SET admin_reply = ?, status = 'answered', answered_at = datetime('now') WHERE id = ?"
  ).run(text, id);
  notify(ticket.user_id, req.user.id, 'support', `Murojaatingizga javob berildi: ${text.slice(0, 80)}`);
  res.json({ ok: true });
});

/* ══════════════════ ZAXIRA / TIKLASH ══════════════════ */
router.get('/admin/backup', authMiddleware, adminOnly, (req, res) => {
  const tables = {};
  for (const t of BACKUP_TABLES) {
    try {
      tables[t] = db.prepare(`SELECT * FROM ${t}`).all();
    } catch {
      tables[t] = [];
    }
  }
  res.json({ app: 'InstaZamin', version: 1, exportedAt: new Date().toISOString(), tables });
});

router.post('/admin/restore', authMiddleware, adminOnly, (req, res) => {
  const backup = req.body?.backup;
  if (!backup || backup.app !== 'InstaZamin' || typeof backup.tables !== 'object')
    return res.status(400).json({ error: "Zaxira fayli noto'g'ri" });

  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    for (const t of BACKUP_TABLES) db.prepare(`DELETE FROM ${t}`).run();
    for (const t of BACKUP_TABLES) {
      const rows = backup.tables[t];
      if (!Array.isArray(rows) || !rows.length) continue;
      const allowed = db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
      const cols = Object.keys(rows[0]);
      if (!cols.every((c) => allowed.includes(c))) throw new Error(`${t} jadvali ustunlari mos emas`);
      const stmt = db.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`);
      for (const row of rows) stmt.run(...cols.map((c) => row[c]));
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.exec('PRAGMA foreign_keys = ON');
    return res.status(400).json({ error: `Tiklashda xato: ${err.message}` });
  }
  db.exec('PRAGMA foreign_keys = ON');
  res.json({ ok: true, relogin: true });
});

router.post('/admin/reset', authMiddleware, adminOnly, (req, res) => {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    for (const t of BACKUP_TABLES) db.prepare(`DELETE FROM ${t}`).run();
    db.prepare('DELETE FROM sessions').run();
    db.exec('DELETE FROM sqlite_sequence');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.exec('PRAGMA foreign_keys = ON');
    return res.status(500).json({ error: `Tozalashda xato: ${err.message}` });
  }
  db.exec('PRAGMA foreign_keys = ON');
  seedDemo();
  ensureAdmin();
  res.json({ ok: true, relogin: true });
});

/* ══════════════════ GLOBAL QIDIRUV ══════════════════ */
router.get('/admin/search', authMiddleware, adminOnly, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ users: [], posts: [] });
  const like = `%${q}%`;
  const users = db
    .prepare(
      'SELECT id, username, name, avatar, is_verified FROM users WHERE username LIKE ? OR name LIKE ? ORDER BY id LIMIT 6'
    )
    .all(like, like)
    .map((u) => ({ ...u, is_verified: !!u.is_verified }));
  const posts = db
    .prepare(
      `SELECT p.id, p.caption, p.kind, u.username,
        (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
        (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.caption LIKE ? OR u.username LIKE ?
       ORDER BY p.id DESC LIMIT 6`
    )
    .all(like, like);
  res.json({ users, posts });
});

/** Admin o'z tangasidan boshqa foydalanuvchiga beradi. */
router.post('/admin/coins/grant', authMiddleware, adminOnly, (req, res) => {
  const userId = Number(req.body?.userId);
  const amount = Math.min(100000000, Math.max(1, Math.round(Number(req.body?.amount) || 0)));
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  if (userId === req.user.id) return res.status(400).json({ error: "O'zingizga yubora olmaysiz" });
  db.prepare('INSERT INTO coin_grants (user_id, amount, created_by) VALUES (?, ?, ?)').run(userId, amount, req.user.id);
  notify(userId, req.user.id, 'coins', `Sizga ${amount} ZaminCoin sovg'a qilindi!`);
  res.json({ amount });
});

/* ══════════════════ MILLIONER BUYURTMALARI ══════════════════ */
router.get('/admin/wishes', authMiddleware, adminOnly, (req, res) => {
  const rows = db
    .prepare(
      `SELECT w.id, w.text, w.status, w.created_at, w.updated_at, u.username, u.avatar, u.is_premium
       FROM vip_wishes w JOIN users u ON u.id = w.user_id
       ORDER BY (w.status = 'new') DESC, w.id DESC`
    )
    .all();
  res.json({
    wishes: rows,
    stats: {
      new: count("SELECT COUNT(*) n FROM vip_wishes WHERE status = 'new'"),
      accepted: count("SELECT COUNT(*) n FROM vip_wishes WHERE status = 'accepted'"),
      done: count("SELECT COUNT(*) n FROM vip_wishes WHERE status = 'done'"),
    },
  });
});

router.post('/admin/wishes/:id/status', authMiddleware, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const status = ['new', 'accepted', 'done'].includes(req.body?.status) ? req.body.status : '';
  if (!status) return res.status(400).json({ error: "Noto'g'ri holat" });
  const wish = db.prepare('SELECT * FROM vip_wishes WHERE id = ?').get(id);
  if (!wish) return res.status(404).json({ error: 'Buyurtma topilmadi' });
  db.prepare("UPDATE vip_wishes SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  if (status !== 'new')
    notify(
      wish.user_id,
      req.user.id,
      'wish',
      `G'oya buyurtmangiz holati: ${status === 'done' ? 'Bajarildi' : 'Qabul qilindi'}`
    );
  res.json({ status });
});

module.exports = router;
