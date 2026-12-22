/** Sayt sozlamalari (settings jadvali) uchun kichik yordamchi. */
const db = require('./db');

function getSetting(key, fallback = '') {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : fallback;
  } catch {
    return fallback;
  }
}

function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value));
}

const isCommentsDisabled = () => getSetting('comments_disabled') === '1';

module.exports = { getSetting, setSetting, isCommentsDisabled };
