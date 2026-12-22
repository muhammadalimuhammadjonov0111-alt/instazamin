export function timeAgo(value?: string | null): string {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T') + 'Z');
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return 'hozirgina';
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} kun oldin`;
  return date.toLocaleDateString();
}
