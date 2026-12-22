const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { saveImage, basicUser, postPreview } = require('../helpers');
const { sseSend, isOnline } = require('../sse');

const router = express.Router();

/** Chatda yuborilishi mumkin bo'lgan stikerlar (frontend bilan bir xil). */
const STICKER_KEYS = ['heart', 'fire', 'laugh', 'star', 'rocket', 'crown', 'party', 'coffee', 'sparkles', 'ghost', 'cat', 'zap'];
const sameSticker = (value) => (STICKER_KEYS.includes(String(value || '')) ? String(value) : '');

function getOrCreateConversation(a, b) {
  const u1 = Math.min(Number(a), Number(b));
  const u2 = Math.max(Number(a), Number(b));
  let conv = db.prepare('SELECT * FROM conversations WHERE user1 = ? AND user2 = ?').get(u1, u2);
  if (!conv) {
    const info = db.prepare('INSERT INTO conversations (user1, user2) VALUES (?, ?)').run(u1, u2);
    conv = { id: Number(info.lastInsertRowid) };
  }
  return conv;
}

function getConversationForUser(id, userId) {
  return db
    .prepare('SELECT * FROM conversations WHERE id = ? AND (user1 = ? OR user2 = ?)')
    .get(Number(id), userId, userId);
}

function messageWithExtras(m, viewerId) {
  const reactions = db
    .prepare(
      `SELECT emoji, COUNT(*) AS count, MAX(user_id = ?) AS mine
       FROM message_reactions WHERE message_id = ? GROUP BY emoji`
    )
    .all(viewerId, m.id)
    .map((r) => ({ emoji: r.emoji, count: r.count, mine: !!r.mine }));
  return {
    ...m,
    deleted: !!m.deleted,
    reactions,
    sharedPost: m.shared_post_id ? postPreview(m.shared_post_id) : null,
  };
}

function reactionsFor(messageId, viewerId) {
  return db
    .prepare('SELECT emoji, COUNT(*) AS count, MAX(user_id = ?) AS mine FROM message_reactions WHERE message_id = ? GROUP BY emoji')
    .all(viewerId, messageId)
    .map((r) => ({ emoji: r.emoji, count: r.count, mine: !!r.mine }));
}

router.get('/conversations', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.user1, c.user2, c.created_at,
        (SELECT CASE WHEN m.deleted = 1 THEN 'Xabar o''chirildi'
                     WHEN m.sticker != '' THEN 'Stiker'
                     WHEN m.text != '' THEN m.text
                     WHEN m.image != '' THEN 'Rasm'
                     WHEN m.shared_post_id IS NOT NULL THEN 'Post'
                     ELSE '' END
         FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_text,
        (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_at,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.read_at IS NULL) AS unread,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS msg_count
       FROM conversations c
       WHERE c.user1 = ? OR c.user2 = ?
       ORDER BY COALESCE(last_at, c.created_at) DESC`
    )
    .all(req.user.id, req.user.id, req.user.id);

  const conversations = rows.map((c) => {
    const otherId = c.user1 === req.user.id ? c.user2 : c.user1;
    const other = basicUser(otherId);
    const demo = db.prepare('SELECT is_demo FROM users WHERE id = ?').get(otherId);
    return {
      id: c.id,
      user: other,
      online: isOnline(otherId) || !!(demo && demo.is_demo),
      lastText: c.last_text,
      lastAt: c.last_at,
      unread: c.unread,
      streak: c.msg_count,
    };
  });
  res.json({ conversations });
});

router.post('/conversations/with/:userId', authMiddleware, (req, res) => {
  const otherId = Number(req.params.userId);
  if (otherId === req.user.id) return res.status(400).json({ error: "O'zingiz bilan chat ochib bo'lmaydi" });
  const other = basicUser(otherId);
  if (!other) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const conv = getOrCreateConversation(req.user.id, otherId);
  res.json({ conversation: { id: conv.id, user: other } });
});

router.get('/conversations/:id/messages', authMiddleware, (req, res) => {
  const conv = getConversationForUser(req.params.id, req.user.id);
  if (!conv) return res.status(404).json({ error: 'Suhbat topilmadi' });
  const otherId = conv.user1 === req.user.id ? conv.user2 : conv.user1;
  const otherDemo = db.prepare('SELECT is_demo FROM users WHERE id = ?').get(otherId);
  const rows = db
    .prepare(
      `SELECT m.id, m.sender_id, m.text, m.image, m.shared_post_id, m.sticker, m.deleted, m.read_at, m.created_at, u.username
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ? ORDER BY m.id ASC LIMIT 500`
    )
    .all(conv.id);
  db.prepare(
    "UPDATE messages SET read_at = datetime('now') WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL"
  ).run(conv.id, req.user.id);
  res.json({
    conversation: { id: conv.id, user: basicUser(otherId), online: isOnline(otherId) || !!(otherDemo && otherDemo.is_demo) },
    messages: rows.map((m) => messageWithExtras(m, req.user.id)),
  });
});

router.post('/conversations/:id/messages', authMiddleware, (req, res) => {
  const conv = getConversationForUser(req.params.id, req.user.id);
  if (!conv) return res.status(404).json({ error: 'Suhbat topilmadi' });
  const { text, image, sharedPostId, sticker } = req.body || {};
  const cleanText = String(text || '').trim().slice(0, 2000);
  const stickerKey = sameSticker(sticker);
  let imageUrl = '';
  if (image) {
    const saved = saveImage(image);
    if (!saved) return res.status(400).json({ error: "Rasm noto'g'ri" });
    if (saved === 'TOO_BIG') return res.status(413).json({ error: 'Rasm juda katta (15MB gacha)' });
    imageUrl = saved;
  }
  let sharedId = null;
  if (sharedPostId) {
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(Number(sharedPostId));
    if (!post) return res.status(404).json({ error: 'Post topilmadi' });
    sharedId = post.id;
  }
  if (!cleanText && !imageUrl && !sharedId && !stickerKey)
    return res.status(400).json({ error: "Xabar bo'sh" });

  const info = db
    .prepare(
      'INSERT INTO messages (conversation_id, sender_id, text, image, shared_post_id, sticker) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(conv.id, req.user.id, cleanText, imageUrl, sharedId, stickerKey);
  const raw = db
    .prepare(
      'SELECT id, sender_id, text, image, shared_post_id, sticker, deleted, read_at, created_at FROM messages WHERE id = ?'
    )
    .get(Number(info.lastInsertRowid));
  const message = messageWithExtras({ ...raw, username: req.user.username }, req.user.id);

  const otherId = conv.user1 === req.user.id ? conv.user2 : conv.user1;
  sseSend(otherId, 'message', { conversationId: conv.id, message, from: basicUser(req.user.id) });

  // Demo profillarga yozilsa, ular avtomatik javob qaytaradi.
  const otherUser = db.prepare('SELECT id, username, is_demo FROM users WHERE id = ?').get(otherId);
  if (otherUser && otherUser.is_demo) {
    const replies = [
      "Zo'r! 🔥",
      'Rahmat! 🙌',
      'Ha, albatta 😄',
      'Qayerdasiz? Keling, kofe ichamiz ☕',
      'Bu juda qiziq! 👀',
      'Yaxshi, kelishdik ✅',
      'Ajoyib, keyin yozaman! 👋',
    ];
    const replySticker = stickerKey && Math.random() < 0.6 ? STICKER_KEYS[Math.floor(Math.random() * STICKER_KEYS.length)] : '';
    const replyText = replySticker ? '' : replies[Math.floor(Math.random() * replies.length)];
    setTimeout(() => {
      try {
        const rInfo = db
          .prepare('INSERT INTO messages (conversation_id, sender_id, text, sticker) VALUES (?, ?, ?, ?)')
          .run(conv.id, otherUser.id, replyText, replySticker);
        const reply = db
          .prepare(
            'SELECT id, sender_id, text, image, shared_post_id, sticker, deleted, read_at, created_at FROM messages WHERE id = ?'
          )
          .get(Number(rInfo.lastInsertRowid));
        sseSend(req.user.id, 'message', {
          conversationId: conv.id,
          message: { ...reply, username: otherUser.username, reactions: [], sharedPost: null },
          from: basicUser(otherUser.id),
        });
      } catch {
        /* baza yopilgan bo'lishi mumkin */
      }
    }, 1400);
  }

  res.json({ message });
});

router.post('/conversations/:id/read', authMiddleware, (req, res) => {
  const conv = getConversationForUser(req.params.id, req.user.id);
  if (!conv) return res.status(404).json({ error: 'Suhbat topilmadi' });
  db.prepare(
    "UPDATE messages SET read_at = datetime('now') WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL"
  ).run(conv.id, req.user.id);
  res.json({ ok: true });
});

router.post('/messages/:id/react', authMiddleware, (req, res) => {
  const messageId = Number(req.params.id);
  const msg = db
    .prepare(
      `SELECT m.id, m.conversation_id, c.user1, c.user2
       FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE m.id = ?`
    )
    .get(messageId);
  if (!msg || (msg.user1 !== req.user.id && msg.user2 !== req.user.id))
    return res.status(404).json({ error: 'Xabar topilmadi' });
  const emoji = String((req.body || {}).emoji || '').slice(0, 8);
  if (!emoji) return res.status(400).json({ error: 'Emoji kerak' });

  const existing = db
    .prepare('SELECT emoji FROM message_reactions WHERE message_id = ? AND user_id = ?')
    .get(messageId, req.user.id);
  db.prepare('DELETE FROM message_reactions WHERE message_id = ? AND user_id = ?').run(messageId, req.user.id);
  if (!existing || existing.emoji !== emoji)
    db.prepare('INSERT INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').run(messageId, req.user.id, emoji);

  const otherId = msg.user1 === req.user.id ? msg.user2 : msg.user1;
  for (const uid of [req.user.id, otherId]) {
    sseSend(uid, 'reaction', {
      conversationId: msg.conversation_id,
      messageId,
      reactions: reactionsFor(messageId, uid),
    });
  }
  res.json({ ok: true });
});

router.delete('/messages/:id', authMiddleware, (req, res) => {
  const msg = db
    .prepare(
      `SELECT m.id, m.sender_id, m.conversation_id, c.user1, c.user2
       FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE m.id = ?`
    )
    .get(Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Xabar topilmadi' });
  if (msg.sender_id !== req.user.id) return res.status(403).json({ error: "Faqat o'z xabaringizni o'chirasiz" });
  db.prepare("UPDATE messages SET deleted = 1, text = '', image = '', shared_post_id = NULL, sticker = '' WHERE id = ?").run(msg.id);
  const otherId = msg.user1 === req.user.id ? msg.user2 : msg.user1;
  sseSend(otherId, 'message-update', { conversationId: msg.conversation_id, messageId: msg.id, deleted: true });
  res.json({ ok: true });
});

module.exports = router;
