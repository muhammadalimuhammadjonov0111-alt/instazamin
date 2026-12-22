const crypto = require('node:crypto');
const express = require('express');
const db = require('../db');
const {
  hashPassword,
  verifyPassword,
  createSession,
  deleteSession,
  authMiddleware,
} = require('../auth');
const { publicUser, userStats, saveImage } = require('../helpers');
const { seedDemo, DEMO_USERNAME } = require('../seed');

const router = express.Router();

/** Parolni tiklash kodlari (email -> { code, expires }). Demo uchun xotirada. */
const resetCodes = new Map();

/** Demo hisob bilan bir bosishda kirish: kerakli demo olamini tayyorlaydi. */
router.post('/demo', (req, res) => {
  seedDemo();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (!user)
    return res.status(400).json({ error: "Demo hisob topilmadi. Ma'lumotlar bazasini tozalab qayta urinib ko'ring." });
  const token = createSession(user.id);
  res.json({ token, user: publicUser(user) });
});

/** Parolni tiklash uchun kod yuborish. Email xizmati yo'q, shuning uchun kod javobda qaytadi. */
router.post('/forgot-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  // Xavfsizlik uchun email mavjud-yo'qligini oshkor qilmaymiz.
  if (!user) return res.json({ ok: true });
  const code = String(crypto.randomInt(100000, 1000000));
  resetCodes.set(email, { code, expires: Date.now() + 10 * 60 * 1000 });
  console.log(`[Parolni tiklash] ${email} uchun kod: ${code}`);
  // Haqiqiy loyihada kod email orqali yuboriladi. Demo rejimda ekranda ko'rsatamiz.
  res.json({ ok: true, devCode: process.env.NODE_ENV === 'production' ? undefined : code });
});

router.post('/reset-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const { code, password } = req.body || {};
  const entry = resetCodes.get(email);
  if (!entry || entry.code !== String(code || '') || entry.expires < Date.now())
    return res.status(400).json({ error: "Kod noto'g'ri yoki muddati o'tgan" });
  if (!password || password.length < 6)
    return res.status(400).json({ error: 'Yangi parol kamida 6 belgi bo\'lsin' });
  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(hashPassword(password), email);
  resetCodes.delete(email);
  res.json({ ok: true });
});

router.post('/register', (req, res) => {
  const { username, email, password, name } = req.body || {};
  if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username || ''))
    return res.status(400).json({ error: "Username 3-20 belgi: harflar, raqamlar, _ yoki . bo'lsin" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ''))
    return res.status(400).json({ error: "Email noto'g'ri" });
  if (!password || password.length < 6)
    return res.status(400).json({ error: "Parol kamida 6 belgi bo'lsin" });

  const exists = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
  if (exists) return res.status(409).json({ error: 'Bu username yoki email band' });

  const info = db
    .prepare('INSERT INTO users (username, email, password_hash, name) VALUES (?, ?, ?, ?)')
    .run(username, String(email).toLowerCase(), hashPassword(password), String(name || '').slice(0, 60));
  const userId = Number(info.lastInsertRowid);

  // Yangi foydalanuvchi eng mashhur 5 ta akkauntni avtomatik kuzatadi (feed bo'sh bo'lmasin).
  db.prepare(
    `INSERT OR IGNORE INTO follows (follower_id, following_id)
     SELECT ?, id FROM users WHERE id != ?
     ORDER BY (SELECT COUNT(*) FROM follows f WHERE f.following_id = users.id) DESC LIMIT 5`
  ).run(userId, userId);

  const token = createSession(userId);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.json({ token, user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { login, password } = req.body || {};
  const row = db
    .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
    .get(login || '', String(login || '').toLowerCase());
  if (!row || !verifyPassword(password || '', row.password_hash))
    return res.status(401).json({ error: "Login yoki parol noto'g'ri" });
  if (row.is_banned) return res.status(403).json({ error: "Akkauntingiz bloklangan. Administrator bilan bog'laning." });
  const token = createSession(row.id);
  res.json({ token, user: publicUser(row) });
});

router.post('/logout', authMiddleware, (req, res) => {
  deleteSession(req.token);
  res.json({ ok: true });
});

router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: { ...publicUser(req.user), email: req.user.email }, stats: userStats(req.user.id) });
});

router.put('/me', authMiddleware, (req, res) => {
  const { username, name, bio, website, avatar } = req.body || {};
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  let newUsername = current.username;
  if (username && username !== current.username) {
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username))
      return res.status(400).json({ error: "Username 3-20 belgi bo'lsin (harflar, raqamlar, _ yoki .)" });
    const taken = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, req.user.id);
    if (taken) return res.status(409).json({ error: 'Bu username band' });
    newUsername = username;
  }

  let avatarUrl = current.avatar;
  if (avatar) {
    const saved = saveImage(avatar);
    if (!saved) return res.status(400).json({ error: "Rasm noto'g'ri" });
    if (saved === 'TOO_BIG') return res.status(413).json({ error: 'Rasm juda katta (15MB gacha)' });
    avatarUrl = saved;
  }

  db.prepare('UPDATE users SET username = ?, name = ?, bio = ?, website = ?, avatar = ? WHERE id = ?').run(
    newUsername,
    typeof name === 'string' ? name.slice(0, 60) : current.name,
    typeof bio === 'string' ? bio.slice(0, 200) : current.bio,
    typeof website === 'string' ? website.slice(0, 120) : current.website,
    avatarUrl,
    req.user.id
  );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
});

router.put('/me/privacy', authMiddleware, (req, res) => {
  const { isPrivate, showOnline } = req.body || {};
  if (typeof isPrivate === 'boolean')
    db.prepare('UPDATE users SET is_private = ? WHERE id = ?').run(isPrivate ? 1 : 0, req.user.id);
  if (typeof showOnline === 'boolean')
    db.prepare('UPDATE users SET show_online = ? WHERE id = ?').run(showOnline ? 1 : 0, req.user.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
});

router.put('/me/password', authMiddleware, (req, res) => {
  const { current, next } = req.body || {};
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(current || '', row.password_hash))
    return res.status(400).json({ error: "Hozirgi parol noto'g'ri" });
  if (!next || next.length < 6)
    return res.status(400).json({ error: "Yangi parol kamida 6 belgi bo'lsin" });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), req.user.id);
  res.json({ ok: true });
});

module.exports = router;
