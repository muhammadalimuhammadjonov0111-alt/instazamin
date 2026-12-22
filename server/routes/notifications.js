const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');

const router = express.Router();

router.get('/notifications', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT n.id, n.type, n.text, n.read, n.post_id, n.created_at, u.id AS actor_id, u.username, u.avatar
       FROM notifications n JOIN users u ON u.id = n.actor_id
       WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 50`
    )
    .all(req.user.id);
  res.json({ notifications: rows.map((r) => ({ ...r, read: !!r.read })) });
});

router.post('/notifications/read', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(req.user.id);
  res.json({ ok: true });
});

module.exports = router;
