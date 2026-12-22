import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase env o'zgaruvchilari mavjudmi. */
export const supabaseReady = Boolean(url && anonKey);

/** Umumiy Supabase klienti (sozlanmagan bo'lsa null - sayt lokal rejimda ishlayveradi). */
export const supabase: SupabaseClient | null = supabaseReady
  ? createClient(url as string, anonKey as string)
  : null;
