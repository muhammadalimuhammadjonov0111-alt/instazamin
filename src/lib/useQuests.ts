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

export const SUPER_BONUS = 300;

interface QuestDay {
  date: string;
  claimed: Record<string, boolean>;
  superClaimed: boolean;
}

const KEY = 'instazamin_quests_v2';
const COUNTER_KEY = 'instazamin_quest_counters_v1';
const EVENT = 'iz:quests';
const COUNTER_EVENT = 'iz:counters';
const BUMP_EVENT = 'iz:quest-bump';
const today = () => new Date().toISOString().slice(0, 10);
const empty = (): QuestDay => ({ date: today(), claimed: {}, superClaimed: false });

interface LocalCounters {
  date: string;
  like: number;
  save: number;
  post: number;
}

const emptyCounters = (): LocalCounters => ({ date: today(), like: 0, save: 0, post: 0 });

function readLocalCounters(): LocalCounters {
  try {
    const v = JSON.parse(localStorage.getItem(COUNTER_KEY) || 'null') as LocalCounters | null;
    if (!v || v.date !== today()) return emptyCounters();
    return { date: today(), like: Number(v.like || 0), save: Number(v.save || 0), post: Number(v.post || 0) };
  } catch {
    return emptyCounters();
  }
}

function writeLocalCounters(c: LocalCounters) {
  localStorage.setItem(COUNTER_KEY, JSON.stringify(c));
  window.dispatchEvent(new Event(COUNTER_EVENT));
}

/** Like/save/post bo'lganda chaqiriladi — lokal hisoblagichni oshiradi. */
export function bumpQuest(key: 'like' | 'save' | 'post', delta = 1) {
  const c = readLocalCounters();
  c[key] = Math.max(0, Number(c[key] || 0) + delta);
  writeLocalCounters(c);
}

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

/** Hozirgi like/save/post holati (server + lokal birlashma). */
export function useQuestCounters(): QuestCounters {
  const [counters, setCounters] = useState<QuestCounters>({ liked: 0, saved: 0, postsToday: 0 });

  const load = useCallback(async () => {
    const local = readLocalCounters();
    let server: QuestCounters = { liked: 0, saved: 0, postsToday: 0 };
    try {
      const d = await api<Partial<QuestCounters>>('/me/counters');
      server = {
        liked: Number(d?.liked || 0),
        saved: Number(d?.saved || 0),
        postsToday: Number(d?.postsToday || 0),
      };
    } catch {
      /* server yo'q bo'lsa lokal kifoya */
    }
    // Eng katta qiymatni olamiz (server yoki lokal) — qaytmasin.
    setCounters({
      liked: Math.max(local.like, server.liked),
      saved: Math.max(local.save, server.saved),
      postsToday: Math.max(local.post, server.postsToday),
    });
  }, []);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener(COUNTER_EVENT, sync);
    window.addEventListener(BUMP_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COUNTER_EVENT, sync);
      window.removeEventListener(BUMP_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [load]);

  return counters;
}

/** Like/save/postdan keyin hisoblagichlarni yangilash. */
export function refreshQuestCounters() {
  window.dispatchEvent(new Event(COUNTER_EVENT));
}
