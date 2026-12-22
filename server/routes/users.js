const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { publicUser, userStats, getPosts, notify } = require('../helpers');

const router = express.Router();

router.get('/me/counters', authMiddleware, (req, res) => {
  const liked = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE user_id = ?').get(req.user.id).n;
  const saved = db.prepare('SELECT COUNT(*) AS n FROM saves WHERE user_id = ?').get(req.user.id).n;
  const postsToday = db
    .prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND date(created_at) = date('now')")
    .get(req.user.id).n;
  res.json({ liked, saved, postsToday });
});

/** Profil statistikasi (Professional Dashboard). */
router.get('/users/:username/insights', authMiddleware, (req, res) => {
  const u = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!u) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const stats = userStats(u.id);
  const totals = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?) AS likes,
        (SELECT COUNT(*) FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?) AS comments`
    )
    .get(u.id, u.id);
  const topPosts = db
    .prepare(
      `SELECT p.id, p.caption, p.kind,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments,
        (SELECT url FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb,
        (SELECT type FROM post_media pm WHERE pm.post_id = p.id ORDER BY position LIMIT 1) AS thumb_type
       FROM posts p WHERE p.user_id = ?
       ORDER BY likes DESC, p.id DESC LIMIT 3`
    )
    .all(u.id);
  const views = totals.likes * 12 + totals.comments * 30 + stats.followers * 3 + stats.posts * 40;
  const visits = stats.followers * 4 + stats.posts * 7;
  const labels = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
  const growth = labels.map((label, i) => ({
    label,
    value: Math.max(0, Math.round(stats.followers * (0.82 + i * 0.03) + Math.sin(i * 1.4) * 2)),
  }));
  res.json({
    views,
    visits,
    followers: stats.followers,
    posts: stats.posts,
    likes: totals.likes,
    comments: totals.comments,
    topPosts,
    growth,
  });
});

router.get('/users/:username', authMiddleware, (req, res) => {
  const u = db
    .prepare(
      'SELECT id, username, name, bio, website, avatar, is_verified, is_admin, is_premium, role, created_at FROM users WHERE username = ?'
    )
    .get(req.params.username);
  if (!u) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const isFollowing = !!db
    .prepare("SELECT 1 AS x FROM follows WHERE follower_id = ? AND following_id = ? AND status = 'accepted'")
    .get(req.user.id, u.id);
  res.json({ user: publicUser(u), stats: userStats(u.id), isFollowing, isMe: u.id === req.user.id });
});

router.get('/users/:username/posts', authMiddleware, (req, res) => {
  const u = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!u) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const tab = req.query.tab || 'posts';
  if (tab === 'saved') {
    if (u.id !== req.user.id) return res.status(403).json({ error: "Bu bo'lim faqat o'zingizga ko'rinadi" });
    return res.json({
      posts: getPosts('p.id IN (SELECT post_id FROM saves WHERE user_id = ?)', [u.id], req.user.id),
    });
  }
  if (tab === 'reels') {
    return res.json({ posts: getPosts("p.user_id = ? AND p.kind = 'reel' AND p.archived = 0", [u.id], req.user.id) });
  }
  res.json({ posts: getPosts('p.user_id = ? AND p.archived = 0', [u.id], req.user.id) });
});

router.get('/users/:id/followers', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.bio, u.avatar, u.is_verified,
              EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id = ? AND f2.following_id = u.id) AS isFollowing
       FROM follows f JOIN users u ON u.id = f.follower_id
       WHERE f.following_id = ? ORDER BY f.rowid DESC LIMIT 100`
    )
    .all(req.user.id, Number(req.params.id));
  res.json({
    users: rows.map((r) => ({ ...r, isFollowing: !!r.isFollowing, isMe: r.id === req.user.id, is_verified: !!r.is_verified })),
  });
});

router.get('/users/:id/following', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.bio, u.avatar, u.is_verified,
              EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id = ? AND f2.following_id = u.id) AS isFollowing
       FROM follows f JOIN users u ON u.id = f.following_id
       WHERE f.follower_id = ? ORDER BY f.rowid DESC LIMIT 100`
    )
    .all(req.user.id, Number(req.params.id));
  res.json({
    users: rows.map((r) => ({ ...r, isFollowing: !!r.isFollowing, isMe: r.id === req.user.id, is_verified: !!r.is_verified })),
  });
});

router.post('/users/:id/follow', authMiddleware, (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId)) return res.status(400).json({ error: "Noto'g'ri id" });
  if (targetId === req.user.id) return res.status(400).json({ error: "O'zingizni kuzata olmaysiz" });
  const target = db.prepare('SELECT id, username FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

  const existing = db
    .prepare('SELECT 1 AS x FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, targetId);
  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, targetId);
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, targetId);
    notify(targetId, req.user.id, 'follow', `${req.user.username} sizni kuzatishni boshladi`);
  }
  res.json({ following: !existing, stats: userStats(targetId) });
});

router.get('/users/:username/highlights', authMiddleware, (req, res) => {
  const u = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!u) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const rows = db
    .prepare('SELECT id, title, image FROM highlights WHERE user_id = ? ORDER BY id ASC')
    .all(u.id);
  res.json({ highlights: rows });
});

/** Bloklangan foydalanuvchilar ro'yxati. */
router.get('/blocks', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.avatar, u.is_verified
       FROM blocks b JOIN users u ON u.id = b.blocked_id
       WHERE b.blocker_id = ? ORDER BY b.created_at DESC`
    )
    .all(req.user.id);
  res.json({ users: rows.map((u) => ({ ...u, is_verified: !!u.is_verified })) });
});

/** Bloklash / blokdan chiqarish (toggle). */
router.post('/users/:id/block', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: "O'zingizni bloklay olmaysiz" });
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id))
    return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const exists = db
    .prepare('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?')
    .get(req.user.id, id);
  if (exists) db.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(req.user.id, id);
  else db.prepare('INSERT INTO blocks (blocker_id, blocked_id) VALUES (?, ?)').run(req.user.id, id);
  res.json({ blocked: !exists });
});

router.delete('/blocks/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});

router.get('/suggested', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, username, name, bio, avatar, is_verified FROM users
       WHERE id != ? AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
       ORDER BY (SELECT COUNT(*) FROM follows f WHERE f.following_id = users.id) DESC, id DESC
       LIMIT 6`
    )
    .all(req.user.id, req.user.id);
  res.json({ users: rows.map((r) => ({ ...r, is_verified: !!r.is_verified })) });
});

router.get('/search', authMiddleware, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ users: [] });
  const rows = db
    .prepare(
      `SELECT id, username, name, bio, avatar, is_verified,
        (SELECT COUNT(*) FROM follows f WHERE f.following_id = users.id) AS followers
       FROM users WHERE username LIKE ? OR name LIKE ? OR bio LIKE ?
       ORDER BY followers DESC LIMIT 20`
    )
    .all(`%${q}%`, `%${q}%`, `%${q}%`);
  res.json({ users: rows.map((r) => ({ ...r, is_verified: !!r.is_verified })) });
});

module.exports = router;
