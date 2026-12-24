/*
 * Profil uchun raqamli vizitka (multi-link bio).
 * Telegram, sayt/YouTube va telefon raqami — lokal keshda saqlanadi,
 * shunda hech qanday server xatoliksiz ishlaydi.
 */

export interface ProfileLinks {
  telegram?: string;
  website?: string;
  phone?: string;
}

const keyFor = (username: string): string => `instazamin_links_${username.trim().toLowerCase()}`;

/** Foydalanuvchining havolalarini o'qiydi (bo'lmasa — bo'sh obyekt). */
export function loadProfileLinks(username: string): ProfileLinks {
  if (!username) return {};
  try {
    const raw = localStorage.getItem(keyFor(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ProfileLinks;
    return {
      telegram: parsed?.telegram?.trim() || undefined,
      website: parsed?.website?.trim() || undefined,
      phone: parsed?.phone?.trim() || undefined,
    };
  } catch {
    return {};
  }
}

/** Havolalarni saqlaydi (bo'sh qiymatlar olib tashlanadi). */
export function saveProfileLinks(username: string, links: ProfileLinks): void {
  if (!username) return;
  try {
    const clean: ProfileLinks = {
      telegram: links.telegram?.trim() || undefined,
      website: links.website?.trim() || undefined,
      phone: links.phone?.trim() || undefined,
    };
    if (!clean.telegram && !clean.website && !clean.phone) {
      localStorage.removeItem(keyFor(username));
      return;
    }
    localStorage.setItem(keyFor(username), JSON.stringify(clean));
  } catch {
    /* localStorage yopiq bo'lsa — jim o'tamiz */
  }
}

/** Username o'zgarganda havolalarni yangi kalitcha ko'chiradi. */
export function migrateProfileLinks(oldUsername: string, newUsername: string): void {
  if (!oldUsername || !newUsername || oldUsername.toLowerCase() === newUsername.toLowerCase()) return;
  const existing = loadProfileLinks(newUsername);
  if (existing.telegram || existing.website || existing.phone) return;
  const previous = loadProfileLinks(oldUsername);
  if (previous.telegram || previous.website || previous.phone) {
    saveProfileLinks(newUsername, previous);
    try {
      localStorage.removeItem(keyFor(oldUsername));
    } catch {
      /* jim */
    }
  }
}

/** Havolada protokol bo'lmasa https:// qo'shamiz. */
export function normalizeWebsite(value: string): string {
  const v = value.trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:)/i.test(v)) return v;
  return `https://${v}`;
}

/** Telegram username'ni to'liq havolaga aylantiradi. */
export function telegramUrl(value: string): string {
  const v = value.trim().replace(/^@+/, '');
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return `https://t.me/${v}`;
}

/** Telefon raqamini tel: havolasiga aylantiradi. */
export function phoneHref(value: string): string {
  const digits = value.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : '';
}

/** Telegram ko'rinishidagi qisqa matn (@username). */
export function telegramLabel(value: string): string {
  const v = value.trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v.replace(/^https?:\/\/(www\.)?/i, '');
  return v.startsWith('@') ? v : `@${v}`;
}

/** Kamida bitta havola bormi? */
export function hasLinks(links: ProfileLinks): boolean {
  return !!(links.telegram?.trim() || links.website?.trim() || links.phone?.trim());
}
