const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { publicUser } = require('../helpers');

const router = express.Router();

/** Foydalanuvchi adminga murojaat yuboradi. */
router.post('/tickets', authMiddleware, (req, res) => {
  const subject = String(req.body?.subject || '').trim().slice(0, 120);
  const text = String(req.body?.text || '').trim().slice(0, 2000);
  if (!subject || !text) return res.status(400).json({ error: 'Mavzu va matn kerak' });
  db.prepare('INSERT INTO tickets (user_id, subject, text) VALUES (?, ?, ?)').run(req.user.id, subject, text);
  res.json({ ok: true });
});

/** O'z murojaatlari va admin javoblari. */
router.get('/tickets', authMiddleware, (req, res) => {
  const tickets = db
    .prepare(
      `SELECT id, subject, text, status, admin_reply, created_at, answered_at
       FROM tickets WHERE user_id = ? ORDER BY id DESC LIMIT 30`
    )
    .all(req.user.id);
  res.json({ tickets });
});

/** Millioner mukofoti: umrbod tasdiq + premium (demo). */
router.post('/millionaire/claim', authMiddleware, (req, res) => {
  db.prepare('UPDATE users SET is_verified = 1, is_premium = 1 WHERE id = ?').run(req.user.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
});

/** Admin bergan tangalarni olish. */
router.post('/coins/claim', authMiddleware, (req, res) => {
  const rows = db
    .prepare('SELECT id, amount FROM coin_grants WHERE user_id = ? AND claimed = 0')
    .all(req.user.id);
  if (!rows.length) return res.json({ amount: 0 });
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const mark = db.prepare('UPDATE coin_grants SET claimed = 1 WHERE id = ?');
  for (const r of rows) mark.run(r.id);
  res.json({ amount: total });
});

/** Millioner g'oya buyurtmasi (1 marta). */
router.post('/wishes', authMiddleware, (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 1000);
  if (text.length < 10) return res.status(400).json({ error: "G'oyani batafsil yozing" });
  const existing = db.prepare('SELECT id FROM vip_wishes WHERE user_id = ?').get(req.user.id);
  if (existing) return res.status(400).json({ error: 'Siz allaqachon buyurtma bergansiz (1 ta imkoniyat)' });
  db.prepare('INSERT INTO vip_wishes (user_id, text) VALUES (?, ?)').run(req.user.id, text);
  res.json({ ok: true });
});

router.get('/wishes', authMiddleware, (req, res) => {
  const wishes = db
    .prepare('SELECT id, text, status, created_at FROM vip_wishes WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json({ wishes });
});

module.exports = router;
