import { addCoins } from './useCoins';

/** Promo-kodlar (Sozlamalar bo'limida kiritiladi). */
export const PROMO_CODES: Record<string, number> = {
  ZAMIN2026: 150,
  VIP2026: 300,
};

const KEY = 'instazamin_promos_used';

export function getUsedPromos(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function redeemPromo(code: string): { ok: boolean; message: string } {
  const clean = code.trim().toUpperCase();
  const amount = PROMO_CODES[clean];
  if (!amount) return { ok: false, message: "Promo-kod noto'g'ri" };
  const used = getUsedPromos();
  if (used.includes(clean)) return { ok: false, message: 'Bu kod allaqachon ishlatilgan' };
  localStorage.setItem(KEY, JSON.stringify([...used, clean]));
  addCoins(amount);
  return { ok: true, message: `+${amount} ZaminCoin qo'shildi!` };
}
