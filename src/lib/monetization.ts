import { supabase } from './supabase';

/** Halol monetizatsiya: faqat Supabase (hech qanday localStorage asosiy ma'lumot emas). */

export type ServiceType =
  | 'verified'
  | 'vip'
  | 'business'
  | 'top_listing'
  | 'market_listing'
  | 'market_top_listing';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequest {
  id: string;
  user_id: string;
  username: string | null;
  service_type: string;
  amount_uzs: number;
  receipt_note: string | null;
  status: string;
  created_at: string;
}

export interface MarketListing {
  id: string;
  seller_id: string;
  seller_username: string | null;
  title: string;
  price: string | null;
  location: string | null;
  category: string | null;
  image_url: string | null;
  phone: string | null;
  is_top: boolean | null;
  top_until: string | null;
  created_at: string;
}

export interface SponsoredAd {
  id: string;
  sponsor_name: string;
  title: string;
  description: string | null;
  image_url: string | null;
  action_url: string;
  button_text: string | null;
  is_active: boolean | null;
  created_at: string;
}

export interface VipProfile {
  id: string;
  username: string;
  is_verified: boolean | null;
  vip_until: string | null;
}

export const VIP_PLANS = [
  {
    key: 'verified' as const,
    name: 'Verified Nishon',
    price: 15000,
    period: '/ oy',
    badge: 'Rasmiy tasdiq',
    Icon: 'BadgeCheck',
    features: ['Profil yonida rasmiy ko‘k tasdiqlash galochkasi (BadgeCheck)', 'Postlarda ustuvor ko‘rinish', 'Ishonchli akkaunt belgisi'],
  },
  {
    key: 'vip' as const,
    name: 'InstaZamin VIP',
    price: 29000,
    period: '/ oy',
    badge: 'Eng mashhur',
    Icon: 'Crown',
    features: ['Oltin VIP maqomi (Crown)', 'Jonli Xona ochish huquqi', 'Maxsus profil ramkasi', 'Kunlik +200 ZaminCoin'],
    featured: true,
  },
  {
    key: 'business' as const,
    name: 'Biznes Pro',
    price: 49000,
    period: '/ oy',
    badge: 'Barchasi birga',
    Icon: 'BriefcaseBusiness',
    features: ['Ham Verified nishon, ham VIP maqom', 'Market’da 3 ta bepul TOP e’lon huquqi', 'Jonli Xona va maxsus oltin ramka', 'Kunlik +200 ZaminCoin'],
  },
];

/** Bozor tariflari: 7 kunlik oddiy va 7 kunlik TOP e'lon. */
export const MARKET_LISTING_PRICE = 5000;
export const MARKET_TOP_PRICE = 15000;
export const MARKET_LISTING_DAYS = 7;
export const TOP_PROMO_PRICE = 15000;
export const TOP_PROMO_DAYS = 7;

export const SERVICE_LABELS: Record<string, string> = {
  verified: 'Verified Nishon',
  vip: 'InstaZamin VIP',
  business: 'Biznes Pro',
  top_listing: 'TOP E’lon (7 kun)',
  market_listing: 'Oddiy e’lon (7 kun)',
  market_top_listing: 'TOP e’lon (7 kun)',
};

const db = () => {
  if (!supabase) throw new Error('Supabase ulanmagan');
  return supabase;
};

/** Faqat xeshlangan (barqaror) UUID — profiles topilmaganda zaxira. */
function uuidFromUsername(username: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (const ch of username.toLowerCase()) {
    h1 = Math.imul(h1 ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + ch.charCodeAt(0), 0x85ebca6b) >>> 0;
  }
  const hex = (n: number) => n.toString(16).padStart(8, '0');
  return `${hex(h1).slice(0, 8)}-${hex(h1).slice(8, 12)}-4${hex(h2).slice(1, 4)}-8${hex(h2).slice(4, 7)}-${hex(h1)}${hex(h2).slice(0, 4)}`.slice(0, 36);
}

function daysFromNow(days: number, from?: string | null): string {
  const base = from && !Number.isNaN(Date.parse(from)) && new Date(from) > new Date() ? new Date(from) : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString();
}

/** Username orqali profiles.id (UUID) va VIP holatini olamiz. */
export async function fetchVipProfile(username: string): Promise<VipProfile | null> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, username, is_verified, vip_until')
    .eq('username', username)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as VipProfile | null) ?? null;
}

/** To'lov so'rovini yaratish (user_id = profiles.id UUID). */
export async function createPaymentRequest(input: {
  username: string;
  service_type: ServiceType;
  amount_uzs: number;
  receipt_note?: string | null;
}): Promise<PaymentRequest> {
  let profile = await fetchVipProfile(input.username).catch(() => null);
  if (!profile) {
    const { data, error } = await db()
      .from('profiles')
      .upsert({ username: input.username, full_name: input.username }, { onConflict: 'username' })
      .select('id, username, is_verified, vip_until')
      .single();
    if (error) throw new Error(error.message);
    profile = data as VipProfile;
  }
  const { data, error } = await db()
    .from('payment_requests')
    .insert({
      user_id: profile.id || uuidFromUsername(input.username),
      username: input.username,
      service_type: input.service_type,
      amount_uzs: input.amount_uzs,
      receipt_note: input.receipt_note || null,
      status: 'pending',
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as PaymentRequest;
}

export async function fetchPaymentRequests(username?: string): Promise<PaymentRequest[]> {
  let q = db()
    .from('payment_requests')
    .select('*')
    .neq('service_type', 'payment_receiver_config')
    .order('created_at', { ascending: false })
    .limit(200);
  if (username) q = q.eq('username', username);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data as PaymentRequest[]) || [];
}

/** Admin: bitta tugma bilan tasdiqlash va profiles / market_listings ni faollashtirish. */
export async function approvePaymentRequest(req: PaymentRequest): Promise<void> {
  const client = db();
  const note = req.receipt_note || '';

  if (req.service_type === 'verified') {
    const { error } = await client.from('profiles').update({ is_verified: true }).eq('id', req.user_id);
    if (error) throw new Error(error.message);
    if (req.username) {
      await client.from('profiles').update({ is_verified: true }).eq('username', req.username);
    }
  } else if (req.service_type === 'vip') {
    const current = req.username ? await fetchVipProfile(req.username) : null;
    const vipUntil = daysFromNow(30, current?.vip_until);
    const { error } = await client.from('profiles').update({ vip_until: vipUntil }).eq('id', req.user_id);
    if (error) throw new Error(error.message);
    if (req.username) {
      await client.from('profiles').update({ vip_until: vipUntil }).eq('username', req.username);
    }
  } else if (req.service_type === 'business') {
    const current = req.username ? await fetchVipProfile(req.username) : null;
    const vipUntil = daysFromNow(30, current?.vip_until);
    const patch = { is_verified: true, vip_until: vipUntil };
    const { error } = await client.from('profiles').update(patch).eq('id', req.user_id);
    if (error) throw new Error(error.message);
    if (req.username) {
      await client.from('profiles').update(patch).eq('username', req.username);
    }
  } else if (
    req.service_type === 'top_listing' ||
    req.service_type === 'market_listing' ||
    req.service_type === 'market_top_listing'
  ) {
    const listingId = note
      .split(' | ')[0]
      .replace(/^(listing:|market-listing:|market-top-listing:)/, '')
      .trim();
    if (req.service_type !== 'market_listing' && listingId) {
      const { error } = await client
        .from('market_listings')
        .update({ is_top: true, top_until: daysFromNow(TOP_PROMO_DAYS) })
        .eq('id', listingId);
      if (error) throw new Error(error.message);
    }
  }

  const { error } = await client.from('payment_requests').update({ status: 'approved' }).eq('id', req.id);
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
}

export async function rejectPaymentRequest(id: string): Promise<void> {
  const { error } = await db().from('payment_requests').update({ status: 'rejected' }).eq('id', id);
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
}

/** TOP e'lonlar birinchi, keyin yangi e'lonlar. Muddat tugagan TOP avtomatik pasayadi. */
export async function fetchMarketListings(): Promise<MarketListing[]> {
  const { data, error } = await db()
    .from('market_listings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const now = Date.now();
  const rows = ((data as MarketListing[]) || []).map((r) => {
    const activeTop = Boolean(r.is_top) && (!r.top_until || Date.parse(r.top_until) > now);
    return { ...r, is_top: activeTop };
  });
  rows.sort((a, b) => Number(b.is_top) - Number(a.is_top) || Date.parse(b.created_at) - Date.parse(a.created_at));
  return rows;
}

export async function createMarketListing(input: {
  seller_id: string;
  seller_username: string;
  title: string;
  price: string;
  location: string;
  category?: string;
  phone: string;
  image_url?: string | null;
}): Promise<MarketListing> {
  const { data, error } = await db()
    .from('market_listings')
    .insert({
      seller_id: input.seller_id,
      seller_username: input.seller_username,
      title: input.title,
      price: String(input.price),
      location: input.location || "O'zbekiston",
      category: input.category || 'Umumiy',
      phone: input.phone,
      image_url: input.image_url || null,
      is_top: false,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
  return data as MarketListing;
}

/** Pullik e'lon: market_listings + payment_requests birga yaratiladi, admin tasdiqlagach faollashadi. */
export async function createPaidMarketListing(
  input: Parameters<typeof createMarketListing>[0],
  tariff: 'simple' | 'top',
  receiptNote: string
): Promise<{ listing: MarketListing; request: PaymentRequest }> {
  const listing = await createMarketListing(input);
  const prefix = tariff === 'top' ? 'market-top-listing:' : 'market-listing:';
  try {
    const request = await createPaymentRequest({
      username: input.seller_username,
      service_type: tariff === 'top' ? 'market_top_listing' : 'market_listing',
      amount_uzs: tariff === 'top' ? MARKET_TOP_PRICE : MARKET_LISTING_PRICE,
      receipt_note: `${prefix}${listing.id}${receiptNote ? ` | ${receiptNote}` : ''}`,
    });
    window.dispatchEvent(new Event('iz:monetization-changed'));
    return { listing, request };
  } catch (err) {
    // To'lov so'rovi yaratilmasa, yetim e'lon qolmasligi uchun o'chiramiz.
    await db().from('market_listings').delete().eq('id', listing.id);
    throw err;
  }
}

export async function deleteMarketListing(id: string): Promise<void> {
  const { error } = await db().from('market_listings').delete().eq('id', id);
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
}

/** Biznes Pro foydalanuvchisining ishlatilmagan bepul TOP huquqlari soni. */
export function freeTopCredits(username: string, requests: PaymentRequest[]): number {
  const business = requests.filter(
    (r) => r.username === username && r.service_type === 'business' && r.status === 'approved'
  ).length;
  const used = requests.filter(
    (r) =>
      r.username === username &&
      r.service_type === 'top_listing' &&
      (r.receipt_note || '').startsWith('free-top:')
  ).length;
  return Math.max(0, business * 3 - used);
}

/** E'lonni 7 kunga TOP chiqarish: bepul kredit yoki 10 000 so'm so'rov. */
export async function promoteMarketListing(listing: MarketListing, username: string): Promise<'free' | 'paid'> {
  const requests = await fetchPaymentRequests(username);
  const profile = await fetchVipProfile(username);
  if (freeTopCredits(username, requests) > 0 && profile) {
    await createPaymentRequest({
      username,
      service_type: 'top_listing',
      amount_uzs: 0,
      receipt_note: `free-top:${listing.id}`,
    });
    const { error } = await db()
      .from('market_listings')
      .update({ is_top: true, top_until: daysFromNow(TOP_PROMO_DAYS) })
      .eq('id', listing.id);
    if (error) throw new Error(error.message);
    // Bepul so'rov darhol tasdiqlangan hisoblanadi.
    await db()
      .from('payment_requests')
      .update({ status: 'approved' })
      .eq('service_type', 'top_listing')
      .eq('username', username)
      .eq('receipt_note', `free-top:${listing.id}`)
      .eq('status', 'pending');
    window.dispatchEvent(new Event('iz:monetization-changed'));
    return 'free';
  }
  await createPaymentRequest({
    username,
    service_type: 'top_listing',
    amount_uzs: TOP_PROMO_PRICE,
    receipt_note: `listing:${listing.id}`,
  });
  window.dispatchEvent(new Event('iz:monetization-changed'));
  return 'paid';
}

/** Bosh sahifa lentasi uchun aktiv hamkorlik reklamalari. */
export async function fetchActiveSponsoredAds(): Promise<SponsoredAd[]> {
  const { data, error } = await db()
    .from('sponsored_ads')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return (data as SponsoredAd[]) || [];
}

export async function fetchAllSponsoredAds(): Promise<SponsoredAd[]> {
  const { data, error } = await db()
    .from('sponsored_ads')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data as SponsoredAd[]) || [];
}

export async function createSponsoredAd(input: {
  sponsor_name: string;
  title: string;
  description: string;
  image_url: string;
  action_url: string;
  button_text: string;
  is_active?: boolean;
}): Promise<SponsoredAd> {
  const { data, error } = await db()
    .from('sponsored_ads')
    .insert({
      sponsor_name: input.sponsor_name,
      title: input.title,
      description: input.description || '',
      image_url: input.image_url || '',
      action_url: input.action_url || 'https://t.me/instazaminn',
      button_text: input.button_text || 'Batafsil',
      is_active: input.is_active ?? true,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
  return data as SponsoredAd;
}

export async function updateSponsoredAd(id: string, patch: Partial<SponsoredAd>): Promise<void> {
  const { error } = await db().from('sponsored_ads').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
}

export async function deleteSponsoredAd(id: string): Promise<void> {
  const { error } = await db().from('sponsored_ads').delete().eq('id', id);
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event('iz:monetization-changed'));
}

export const PLAN_BY_SERVICE: Record<string, (typeof VIP_PLANS)[number] | null> = {
  verified: VIP_PLANS[0],
  vip: VIP_PLANS[1],
  business: VIP_PLANS[2],
  top_listing: null,
};

export function formatUzs(amount: number): string {
  return `${Number(amount || 0).toLocaleString('uz-UZ')} so'm`;
}
