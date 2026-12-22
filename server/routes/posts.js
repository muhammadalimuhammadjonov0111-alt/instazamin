const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { saveMedia, getPosts, getPostById, notify } = require('../helpers');

const router = express.Router();

router.post('/posts', authMiddleware, (req, res) => {
  const { media, caption, location, kind, music, capsule } = req.body || {};
  const firstEver = db.prepare('SELECT COUNT(*) AS n FROM posts').get().n === 0;
  if (!Array.isArray(media) || !media.length)
    return res.status(400).json({ error: 'Kamida bitta rasm yoki video kerak' });
  if (media.length > 10) return res.status(400).json({ error: "Ko'pi bilan 10 ta media" });

  const saved = [];
  for (const dataUrl of media) {
    const m = saveMedia(dataUrl);
    if (m === 'TOO_BIG') return res.status(413).json({ error: 'Fayl juda katta (15MB gacha)' });
    if (!m) return res.status(400).json({ error: "Noto'g'ri media formati" });
    saved.push(m);
  }

  const capsuleSeconds = Math.min(86400, Math.max(0, Number(capsule) || 0));
  const unlockAt = capsuleSeconds
    ? new Date(Date.now() + capsuleSeconds * 1000).toISOString().slice(0, 19).replace('T', ' ')
    : null;
  const info = db
    .prepare('INSERT INTO posts (user_id, kind, image, caption, location, music, unlock_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      req.user.id,
      kind === 'reel' ? 'reel' : 'post',
      saved[0].url,
      String(caption || '').slice(0, 2200),
      String(location || '').slice(0, 100),
      String(music || '').slice(0, 120),
      unlockAt
    );
  const postId = Number(info.lastInsertRowid);
  const ins = db.prepare('INSERT INTO post_media (post_id, url, type, position) VALUES (?, ?, ?, ?)');
  saved.forEach((m, i) => ins.run(postId, m.url, m.type, i));
  res.json({ post: getPostById(postId, req.user.id), pioneer: firstEver });
});

/** Umumiy kontent statistikasi (jonli hisoblagich). */
router.get('/stats', authMiddleware, (req, res) => {
  res.json({
    posts: db.prepare("SELECT COUNT(*) AS n FROM posts WHERE kind = 'post'").get().n,
    reels: db.prepare("SELECT COUNT(*) AS n FROM posts WHERE kind = 'reel'").get().n,
    users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
  });
});

router.get('/feed', authMiddleware, (req, res) => {
  const posts = getPosts(
    'p.archived = 0 AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?) AND (p.user_id = ? OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?) OR p.user_id IN (SELECT id FROM users WHERE is_admin = 1))',
    [req.user.id, req.user.id, req.user.id],
    req.user.id
  );
  res.json({ posts });
});

router.get('/explore', authMiddleware, (req, res) => {
  res.json({
    posts: getPosts(
      'p.archived = 0 AND p.user_id != ? AND p.user_id NOT IN (SELECT id FROM users WHERE is_shadowbanned = 1) AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?)',
      [req.user.id, req.user.id],
      req.user.id,
      40,
      'p.is_featured DESC, p.id DESC'
    ),
  });
});

router.get('/reels', authMiddleware, (req, res) => {
  res.json({ posts: getPosts("p.kind = 'reel' AND p.archived = 0", [], req.user.id, 40) });
});

router.get('/posts/:id', authMiddleware, (req, res) => {
  const post = getPostById(req.params.id, req.user.id);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  res.json({ post });
});

router.post('/posts/:id/like', authMiddleware, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  const existing = db.prepare('SELECT 1 AS x FROM likes WHERE user_id = ? AND post_id = ?').get(req.user.id, postId);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(req.user.id, postId);
  } else {
    db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(req.user.id, postId);
    notify(post.user_id, req.user.id, 'like', `${req.user.username} postingizni yoqtirdi`, postId);
  }
  const likes = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').get(postId).n;
  res.json({ liked: !existing, likes });
});

router.post('/posts/:id/save', authMiddleware, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  const existing = db.prepare('SELECT 1 AS x FROM saves WHERE user_id = ? AND post_id = ?').get(req.user.id, postId);
  if (existing) db.prepare('DELETE FROM saves WHERE user_id = ? AND post_id = ?').run(req.user.id, postId);
  else db.prepare('INSERT INTO saves (user_id, post_id) VALUES (?, ?)').run(req.user.id, postId);
  res.json({ saved: !existing });
});

router.post('/posts/:id/archive', authMiddleware, (req, res) => {
  const post = db.prepare('SELECT id, user_id, archived FROM posts WHERE id = ?').get(Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Bu sizning postingiz emas' });
  const archived = post.archived ? 0 : 1;
  db.prepare('UPDATE posts SET archived = ? WHERE id = ?').run(archived, post.id);
  res.json({ archived: !!archived });
});

router.get('/archive', authMiddleware, (req, res) => {
  res.json({ posts: getPosts('p.user_id = ? AND p.archived = 1', [req.user.id], req.user.id) });
});

router.delete('/posts/:id', authMiddleware, (req, res) => {
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Bu sizning postingiz emas' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  res.json({ ok: true });
});

/** Post ustidan shikoyat qilish. */
router.post('/posts/:id/report', authMiddleware, (req, res) => {
  const postId = Number(req.params.id);
  const reason = String(req.body?.reason || '').trim().slice(0, 200);
  if (!reason) return res.status(400).json({ error: 'Shikoyat sababini tanlang' });
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post topilmadi' });
  if (post.user_id === req.user.id)
    return res.status(400).json({ error: "O'z postingizni shikoyat qila olmaysiz" });
  const exists = db
    .prepare("SELECT id FROM reports WHERE post_id = ? AND reporter_id = ? AND status = 'open'")
    .get(postId, req.user.id);
  if (exists) return res.json({ ok: true, already: true });
  db.prepare('INSERT INTO reports (post_id, reporter_id, reason) VALUES (?, ?, ?)').run(
    postId,
    req.user.id,
    reason
  );
  res.json({ ok: true });
});

/** Postni 24 soatlik storyga qo'shish. */
router.post('/posts/:id/to-story', authMiddleware, (req, res) => {
  const post = db
    .prepare(
      `SELECT p.id, p.caption,
              (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS url
       FROM posts p WHERE p.id = ?`
    )
    .get(Number(req.params.id));
  if (!post || !post.url) return res.status(404).json({ error: 'Post topilmadi' });
  const info = db
    .prepare('INSERT INTO stories (user_id, image, text) VALUES (?, ?, ?)')
    .run(req.user.id, post.url, String(post.caption || '').slice(0, 120));
  res.json({ story: { id: Number(info.lastInsertRowid), image: post.url } });
});

/** O'z postini TOP ro'yxatiga chiqarish (market chiptasi uchun). */
router.post('/posts/boost-latest', authMiddleware, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(req.user.id);
  if (!post) return res.status(404).json({ error: 'Postingiz topilmadi' });
  db.prepare('UPDATE posts SET is_featured = 1 WHERE id = ?').run(post.id);
  res.json({ postId: post.id });
});

module.exports = router;
