const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const db = require('./db');
const { sseSend } = require('./sse');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const MEDIA_TYPES = {
  png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', gif: 'image',
  mp4: 'video', webm: 'video', mov: 'video', ogg: 'video',
};

/** dataURL -> { url, type } | 'TOO_BIG' | null */
function saveMedia(dataUrl) {
  const match = /^data:(image|video)\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl || '');
  if (!match) return null;
  const kind = match[1].toLowerCase();
  let ext = match[2].toLowerCase();
  if (ext === 'jpeg') ext = 'jpg';
  if (ext === 'quicktime') ext = 'mov';
  if (!MEDIA_TYPES[ext] || MEDIA_TYPES[ext] !== kind) return null;
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 15 * 1024 * 1024) return 'TOO_BIG';
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, name), buffer);
  return { url: `/uploads/${name}`, type: kind };
}

/** Faqat rasm qabul qiladi (avatar, story). */
function saveImage(dataUrl) {
  const media = saveMedia(dataUrl);
  if (!media || media === 'TOO_BIG') return media;
  if (media.type !== 'image') return null;
  return media.url;
}

/** Ovozli xabar/izoh (audio dataURL) -> /uploads/... */
const AUDIO_EXT = { webm: 'webm', mp3: 'mp3', mpeg: 'mp3', ogg: 'ogg', wav: 'wav', mp4: 'm4a', m4a: 'm4a' };
function saveAudio(dataUrl) {
  const match = /^data:audio\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl || '');
  if (!match) return null;
  const ext = AUDIO_EXT[match[1].toLowerCase()];
  if (!ext) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 15 * 1024 * 1024) return 'TOO_BIG';
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, name), buffer);
  return `/uploads/${name}`;
}

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    name: u.name || '',
    bio: u.bio,
    website: u.website || '',
    avatar: u.avatar,
    is_verified: !!u.is_verified,
    is_admin: !!u.is_admin,
    is_premium: !!u.is_premium,
    is_private: !!u.is_private,
    role: u.role || '',
  };
}

function basicUser(id) {
  return db.prepare('SELECT id, username, name, avatar, is_verified FROM users WHERE id = ?').get(Number(id));
}

function userStats(userId) {
  const realFollowers = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE following_id = ?').get(userId).n;
  const bonus = db.prepare('SELECT COALESCE(bonus_followers, 0) AS n FROM users WHERE id = ?').get(userId)?.n || 0;
  const followers = realFollowers + bonus;
  const following = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE follower_id = ?').get(userId).n;
  const posts = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND archived = 0').get(userId).n;
  return { followers, following, posts };
}

function notify(userId, actorId, type, text, postId = null) {
  if (!userId || Number(userId) === Number(actorId)) return;
  db.prepare('INSERT INTO notifications (user_id, actor_id, type, text, post_id) VALUES (?, ?, ?, ?, ?)')
    .run(Number(userId), Number(actorId), type, text, postId);
  sseSend(userId, 'notification', { type, text, postId });
}

/** Postlarni media, like, saqlash holatlari bilan birga oladi. */
function getPosts(whereSql, params, viewerId, limit = 60, orderSql = 'p.id DESC') {
  const rows = db
    .prepare(
      `SELECT p.id, p.kind, p.caption, p.location, p.music, p.created_at, p.archived, p.is_featured, p.is_sponsored, p.unlock_at,
              u.id AS user_id, u.username, u.name, u.avatar, u.role,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments,
              EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked,
              EXISTS(SELECT 1 FROM saves s WHERE s.post_id = p.id AND s.user_id = ?) AS saved
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE ${whereSql}
       ORDER BY ${orderSql} LIMIT ?`
    )
    .all(viewerId, viewerId, ...params, limit);

  const mediaStmt = db.prepare('SELECT url, type FROM post_media WHERE post_id = ? ORDER BY position ASC');
  const recentCommentsStmt = db.prepare(
    `SELECT c.id, c.text, u.username FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ? ORDER BY c.id DESC LIMIT 2`
  );
  return rows.map((r) => ({
    ...r,
    liked: !!r.liked,
    saved: !!r.saved,
    archived: !!r.archived,
    media: mediaStmt.all(r.id),
    recentComments: recentCommentsStmt.all(r.id).reverse(),
  }));
}

function getPostById(id, viewerId) {
  return getPosts('p.id = ?', [Number(id)], viewerId, 1)[0] || null;
}

/** Chatda ulashilgan post uchun qisqa ma'lumot. */
function postPreview(id) {
  return (
    db
      .prepare(
        `SELECT p.id, p.image, p.kind, p.caption, u.username
         FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`
      )
      .get(Number(id)) || null
  );
}

module.exports = {
  uploadsDir,
  saveMedia,
  saveImage,
  saveAudio,
  publicUser,
  basicUser,
  userStats,
  notify,
  getPosts,
  getPostById,
  postPreview,
};
