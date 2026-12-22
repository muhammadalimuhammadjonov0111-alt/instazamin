const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { notify, saveAudio } = require('../helpers');
const { isCommentsDisabled } = require('../settings');

const router = express.Router();

router.get('/posts/:id/comments', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.text, c.voice, c.parent_id, c.created_at, u.id AS user_id, u.username, u.avatar,
              (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS likes,
              EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = ?) AS liked
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ? ORDER BY c.id ASC LIMIT 300`
    )
    .all(req.user.id, Number(req.params.id));
  res.json({ comments: rows.map((r) => ({ ...r, liked: !!r.liked })), disabled: isCommentsDisabled() });
});

router.post('/posts/:id/comments', authMiddleware, (req, res) => {
  if (isCommentsDisabled() && !req.user.is_admin)
    return res.status(403).json({ error: 'Izohlar vaqtincha yopilgan' });
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  const text = String((req.body || {}).text || '').trim().slice(0, 500);
  let voiceUrl = '';
  if ((req.body || {}).voice) {
    const saved = saveAudio(String(req.body.voice));
    if (saved === 'TOO_BIG') return res.status(413).json({ error: 'Ovoz juda katta (15MB gacha)' });
    if (!saved) return res.status(400).json({ error: "Ovoz formati noto'g'ri" });
    voiceUrl = saved;
  }
  if (!text && !voiceUrl) return res.status(400).json({ error: "Izoh bo'sh" });
  const parentId = Number((req.body || {}).parentId) || null;
  if (parentId) {
    const parent = db.prepare('SELECT id, user_id FROM comments WHERE id = ? AND post_id = ?').get(parentId, postId);
    if (!parent) return res.status(404).json({ error: 'Javob berilayotgan izoh topilmadi' });
  }
  const info = db
    .prepare('INSERT INTO comments (post_id, user_id, parent_id, text, voice) VALUES (?, ?, ?, ?, ?)')
    .run(postId, req.user.id, parentId, text, voiceUrl);

  notify(post.user_id, req.user.id, 'comment', `${req.user.username} postingizga izoh yozdi`, postId);
  if (parentId) {
    const parent = db.prepare('SELECT user_id FROM comments WHERE id = ?').get(parentId);
    if (parent && parent.user_id !== post.user_id) {
      notify(parent.user_id, req.user.id, 'reply', `${req.user.username} izohingizga javob berdi`, postId);
    }
  }

  const comment = db
    .prepare(
      `SELECT c.id, c.text, c.parent_id, c.created_at, u.id AS user_id, u.username, u.avatar, 0 AS likes, 0 AS liked
       FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`
    )
    .get(Number(info.lastInsertRowid));
  res.json({ comment });
});

router.delete('/comments/:id', authMiddleware, (req, res) => {
  const c = db
    .prepare('SELECT c.id, c.user_id, p.user_id AS post_owner FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?')
    .get(Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Izoh topilmadi' });
  if (c.user_id !== req.user.id && c.post_owner !== req.user.id)
    return res.status(403).json({ error: "Bu izohni o'chira olmaysiz" });
  db.prepare('DELETE FROM comments WHERE id = ?').run(c.id);
  res.json({ ok: true });
});

router.post('/comments/:id/like', authMiddleware, (req, res) => {
  const commentId = Number(req.params.id);
  const c = db.prepare('SELECT id FROM comments WHERE id = ?').get(commentId);
  if (!c) return res.status(404).json({ error: 'Izoh topilmadi' });
  const existing = db
    .prepare('SELECT 1 AS x FROM comment_likes WHERE user_id = ? AND comment_id = ?')
    .get(req.user.id, commentId);
  if (existing) db.prepare('DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?').run(req.user.id, commentId);
  else db.prepare('INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)').run(req.user.id, commentId);
  const likes = db.prepare('SELECT COUNT(*) AS n FROM comment_likes WHERE comment_id = ?').get(commentId).n;
  res.json({ liked: !existing, likes });
});

module.exports = router;
