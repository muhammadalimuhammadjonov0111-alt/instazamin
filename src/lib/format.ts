/** ISO yoki SQLite sanani xavfsiz parse qiladi (Invalid Date hech qachon qaytmaydi). */
export function safeDate(value?: string | null): Date | null {
  if (!value) return null;
  const raw = String(value).trim();
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/.test(raw);
  const normalized = raw.includes('T') ? (hasTz ? raw : `${raw}Z`) : `${raw.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function timeAgo(value?: string | null): string {
  const date = safeDate(value);
  if (!date) return 'Bugun';
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return 'hozirgina';
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} kun oldin`;
  return date.toLocaleDateString('uz-UZ');
}
