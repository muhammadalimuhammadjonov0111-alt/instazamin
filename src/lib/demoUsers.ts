/*
 * Serverdagi seed (demo) akkauntlari — saytda hech qayerda
 * "haqiqiy foydalanuvchi" sifatida ko'rsatilmaydi.
 * Faqat Supabase profiles jadvalidagi ro'yxatdan o'tganlar va
 * rasmiy @instazamin akkaunti qoladi.
 */
const DEMO_USERNAMES = [
  'zamin_demo',
  'tashkent_vibe',
  'sardor.dev',
  'madina_travel',
  'samarkand_uz',
  'uzb_cars',
  'bukhara_art',
  'dilshod_chef',
  'nilufar_style',
  'it_park_uz',
  'fergana_nature',
] as const;

const DEMO_SET = new Set<string>(DEMO_USERNAMES);

/** Soxta demo akkauntmi? */
export function isDemoUser(username: string | null | undefined): boolean {
  if (!username) return false;
  return DEMO_SET.has(username.trim().toLowerCase());
}

/** Haqiqiy (demo bo'lmagan) foydalanuvchilarni filtrlash. */
export function filterReal<T extends { username?: string | null }>(list: T[]): T[] {
  return list.filter((item) => !isDemoUser(item.username));
}
