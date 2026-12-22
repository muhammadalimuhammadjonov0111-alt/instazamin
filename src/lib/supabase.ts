import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Vercel'da env bo'sh qolsa ham ishlashi uchun zaxira qiymatlar. */
const FALLBACK_URL = 'https://xvcocgnoegfgabfzbccy.supabase.co';
const FALLBACK_KEY = 'sb_publishable_ySLasWKqWDw6C7HIPFf_UA_hvRf266_';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || FALLBACK_URL;
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || FALLBACK_KEY;

/** Supabase sozlanganmi (zaxira bilan doim true). */
export const supabaseReady = Boolean(url && anonKey);

/** Umumiy Supabase klienti. */
export const supabase: SupabaseClient | null = supabaseReady ? createClient(url, anonKey) : null;
