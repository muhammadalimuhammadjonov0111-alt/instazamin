import { addCoins } from './useCoins';

const key = () => `instazamin_video_rewards_${new Date().toISOString().slice(0, 10)}`;

function read(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(key()) || '{}');
  } catch {
    return {};
  }
}

/**
 * Video ko'rish mukofoti (kunlik, takrorlanmaydi):
 * yarmi ko'rilsa +1, oxirigacha ko'rilsa yana +1 (jami 2).
 */
export function rewardVideo(postId: number, percent: number): number {
  if (percent < 50) return 0;
  const map = read();
  const level = map[postId] || 0;
  let gained = 0;
  if (percent >= 50 && level < 1) gained += 1;
  if (percent >= 95 && level < 2) gained += 1;
  if (!gained) return 0;
  map[postId] = percent >= 95 ? 2 : 1;
  localStorage.setItem(key(), JSON.stringify(map));
  addCoins(gained);
  return gained;
}
