import { addProfileCoins, sendCloudMessage, sendCloudNotification } from './cloud';

/** 3 soniya davomida hashamatli 3D hadya oynasi ishlashi uchun event dispatch. */
export function celebrateGift() {
  window.dispatchEvent(new CustomEvent('iz:royal-gift-celebrate'));
}

export interface GiftFlowInput {
  from: string;
  to: string;
  giftName: string;
  giftCoins: number;
}

/**
 * Hashamatli hadyni yetib borish kafolatida:
 *  - ekrada 3 soniya 3D hashamiy oyna portlashi,
 *  - qabul qiluvchining (recipient) profiles jadvalidagi zamin_coins balansi oshiriladi,
 *  - notifications jadvaliga hadya bildirishnomasi yoziladi,
 *  - qabul qiluvchining Direct chatiga (messages) maxsus 3D Hadya xabari yuboriladi.
 */
export async function sendGiftTo({ from, to, giftName, giftCoins }: GiftFlowInput): Promise<void> {
  celebrateGift();
  if (to && to !== from) {
    try {
      await addProfileCoins(to, giftCoins);
    } catch {
      /* balans yangilashdan olda o'tarsinmas */
    }
  }
  try {
    await sendCloudNotification(to, from, 'gift', `${from} ${giftName}ini qabul qildi`);
  } catch {
    /* bildirishnoma yuborilmasa o'tarsinmas */
  }
  await sendCloudMessage({
    sender_username: from,
    receiver_username: to,
    text: JSON.stringify({ type: 'gift', gift_name: giftName, gift_coins: giftCoins }),
    msg_type: 'gift',
    gift_name: giftName,
    gift_coins: giftCoins,
  }).catch(() => {});
}
