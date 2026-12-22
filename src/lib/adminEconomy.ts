/**
 * Admin ZaminCoin balansi - hech qachon foydalanuvchiga ko'rsatilmaydi.
 * Faqat niqob (mask) chiqariladi; raqam interfeysda hech qayerda ishlatilmaydi.
 */
export const ADMIN_BALANCE = 1055845996545465564n;
export const ADMIN_BALANCE_MASK = 'Maxfiy';

/** Admin balansi ko'rsatilmasligi kerak. */
export const shouldHideBalance = (isAdmin: boolean) => isAdmin;
