const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { saveImage, notify, basicUser } = require('../helpers');
const { sseSend } = require('../sse');

const router = express.Router();

router.post('/stories', authMiddleware, (req, res) => {
  const { image, text } = req.body || {};
  const imageUrl = saveImage(image);
  if (!imageUrl) return res.status(400).json({ error: "Rasm noto'g'ri yoki video qo'llanmaydi" });
  if (imageUrl === 'TOO_BIG') return res.status(413).json({ error: 'Rasm juda katta (15MB gacha)' });
  const info = db
    .prepare('INSERT INTO stories (user_id, image, text) VALUES (?, ?, ?)')
    .run(req.user.id, imageUrl, String(text || '').slice(0, 300));
  res.json({ story: { id: Number(info.lastInsertRowid), image: imageUrl, text } });
});

router.get('/stories', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.id, s.user_id, s.image, s.text, s.created_at, u.username, u.name, u.avatar,
              EXISTS(SELECT 1 FROM story_views v WHERE v.story_id = s.id AND v.user_id = ?) AS seen
       FROM stories s JOIN users u ON u.id = s.user_id
       WHERE s.created_at > datetime('now', '-1 day')
       ORDER BY s.id ASC`
    )
    .all(req.user.id);

  const groups = [];
  const byUser = new Map();
  for (const s of rows) {
    if (!byUser.has(s.user_id)) {
      const g = { user: { id: s.user_id, username: s.username, name: s.name, avatar: s.avatar }, stories: [] };
      byUser.set(s.user_id, g);
      groups.push(g);
    }
    byUser.get(s.user_id).stories.push({ id: s.id, image: s.image, text: s.text, created_at: s.created_at, seen: !!s.seen });
  }
  groups.sort((a, b) => (b.user.id === req.user.id) - (a.user.id === req.user.id));
  res.json({ groups });
});

router.post('/stories/:id/view', authMiddleware, (req, res) => {
  const story = db.prepare('SELECT id FROM stories WHERE id = ?').get(Number(req.params.id));
  if (!story) return res.status(404).json({ error: 'Story topilmadi' });
  db.prepare('INSERT OR IGNORE INTO story_views (story_id, user_id) VALUES (?, ?)').run(story.id, req.user.id);
  res.json({ ok: true });
});

router.post('/stories/:id/like', authMiddleware, (req, res) => {
  const story = db.prepare('SELECT id, user_id FROM stories WHERE id = ?').get(Number(req.params.id));
  if (!story) return res.status(404).json({ error: 'Story topilmadi' });
  notify(story.user_id, req.user.id, 'story_like', `${req.user.username} storyingizni yoqtirdi`);
  res.json({ ok: true });
});

router.post('/stories/:id/reply', authMiddleware, (req, res) => {
  const story = db.prepare('SELECT id, user_id FROM stories WHERE id = ?').get(Number(req.params.id));
  if (!story) return res.status(404).json({ error: 'Story topilmadi' });
  const text = String((req.body || {}).text || '').trim().slice(0, 500);
  if (!text) return res.status(400).json({ error: "Javob bo'sh" });

  const u1 = Math.min(req.user.id, story.user_id);
  const u2 = Math.max(req.user.id, story.user_id);
  let conv = db.prepare('SELECT * FROM conversations WHERE user1 = ? AND user2 = ?').get(u1, u2);
  if (!conv) {
    const info = db.prepare('INSERT INTO conversations (user1, user2) VALUES (?, ?)').run(u1, u2);
    conv = { id: Number(info.lastInsertRowid) };
  }
  const info = db
    .prepare('INSERT INTO messages (conversation_id, sender_id, text) VALUES (?, ?, ?)')
    .run(conv.id, req.user.id, `↩️ Storyga javob: ${text}`);
  const message = db
    .prepare('SELECT id, sender_id, text, read_at, created_at FROM messages WHERE id = ?')
    .get(Number(info.lastInsertRowid));
  sseSend(story.user_id, 'message', {
    conversationId: conv.id,
    message: { ...message, username: req.user.username },
    from: basicUser(req.user.id),
  });
  res.json({ ok: true });
});

router.delete('/stories/:id', authMiddleware, (req, res) => {
  const story = db.prepare('SELECT id, user_id FROM stories WHERE id = ?').get(Number(req.params.id));
  if (!story) return res.status(404).json({ error: 'Story topilmadi' });
  if (story.user_id !== req.user.id) return res.status(403).json({ error: 'Bu sizning storyingiz emas' });
  db.prepare('DELETE FROM stories WHERE id = ?').run(story.id);
  res.json({ ok: true });
});

module.exports = router;
