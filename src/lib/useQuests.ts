import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Heart, ImagePlus, type LucideIcon } from 'lucide-react';
import { api } from '../api/client';
import { addCoins } from './useCoins';

export interface Quest {
  key: 'like' | 'save' | 'post';
  label: string;
  goal: number;
  reward: number;
  Icon: LucideIcon;
}

export const QUESTS: Quest[] = [
  { key: 'like', label: '3 ta postga like bos', goal: 3, reward: 25, Icon: Heart },
  { key: 'save', label: "2 ta postni saqlab qo'y", goal: 2, reward: 20, Icon: Bookmark },
  { key: 'post', label: 'Bugun post yoki reel joyla', goal: 1, reward: 150, Icon: ImagePlus },
];

export const SUPER_BONUS = 50;

interface QuestDay {
  date: string;
  claimed: Record<string, boolean>;
  superClaimed: boolean;
}

const KEY = 'instazamin_quests_v2';
const EVENT = 'iz:quests';
const today = () => new Date().toISOString().slice(0, 10);
const empty = (): QuestDay => ({ date: today(), claimed: {}, superClaimed: false });

export function readQuestDay(): QuestDay {
  try {
    const state = JSON.parse(localStorage.getItem(KEY) || 'null') as QuestDay | null;
    if (!state || state.date !== today()) return empty();
    return state;
  } catch {
    return empty();
  }
}

function write(day: QuestDay) {
  localStorage.setItem(KEY, JSON.stringify(day));
  window.dispatchEvent(new Event(EVENT));
}

/** Mukofotni qo'lda olish - bir marta. */
export function claimQuest(key: string, reward: number): boolean {
  const day = readQuestDay();
  if (day.claimed[key]) return false;
  day.claimed[key] = true;
  write(day);
  addCoins(reward);
  window.dispatchEvent(new CustomEvent('iz:confetti'));
  return true;
}

/** Barcha vazifalar bajarilganda super sandiq bonusi. */
export function claimSuperBonus(): boolean {
  const day = readQuestDay();
  if (day.superClaimed) return false;
  day.superClaimed = true;
  write(day);
  addCoins(SUPER_BONUS);
  window.dispatchEvent(new CustomEvent('iz:confetti'));
  return true;
}

export function useQuestDay(): QuestDay {
  const [day, setDay] = useState(readQuestDay);
  useEffect(() => {
    const sync = () => setDay(readQuestDay());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return day;
}

export interface QuestCounters {
  liked: number;
  saved: number;
  postsToday: number;
}

/** Hozirgi like/save/post holati serverdan (anti-cheat). */
export function useQuestCounters(): QuestCounters {
  const [counters, setCounters] = useState<QuestCounters>({ liked: 0, saved: 0, postsToday: 0 });

  const load = useCallback(async () => {
    try {
      const d = await api<Partial<QuestCounters>>('/me/counters');
      setCounters({
        liked: Number(d?.liked || 0),
        saved: Number(d?.saved || 0),
        postsToday: Number(d?.postsToday || 0),
      });
    } catch {
      /* jim */
    }
  }, []);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener('iz:counters', sync);
    return () => window.removeEventListener('iz:counters', sync);
  }, [load]);

  return counters;
}

/** Like/save/postdan keyin hisoblagichlarni yangilash. */
export function refreshQuestCounters() {
  window.dispatchEvent(new Event('iz:counters'));
}
