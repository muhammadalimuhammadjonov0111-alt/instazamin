const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');

const router = express.Router();

router.get('/notes', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT n.id, n.text, n.created_at, u.id AS user_id, u.username, u.avatar
       FROM notes n JOIN users u ON u.id = n.user_id
       WHERE n.created_at > datetime('now', '-1 day')
       ORDER BY n.id DESC LIMIT 30`
    )
    .all();
  res.json({ notes: rows });
});

router.post('/notes', authMiddleware, (req, res) => {
  const text = String((req.body || {}).text || '').trim().slice(0, 60);
  if (!text) return res.status(400).json({ error: "Eslatma bo'sh" });
  db.prepare('DELETE FROM notes WHERE user_id = ?').run(req.user.id);
  const info = db.prepare('INSERT INTO notes (user_id, text) VALUES (?, ?)').run(req.user.id, text);
  res.json({
    note: {
      id: Number(info.lastInsertRowid),
      text,
      user_id: req.user.id,
      username: req.user.username,
      avatar: req.user.avatar,
    },
  });
});

router.delete('/notes/:id', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT id, user_id FROM notes WHERE id = ?').get(Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Eslatma topilmadi' });
  if (note.user_id !== req.user.id) return res.status(403).json({ error: 'Bu sizning eslatmangiz emas' });
  db.prepare('DELETE FROM notes WHERE id = ?').run(note.id);
  res.json({ ok: true });
});

module.exports = router;
