import { supabase } from './supabase';

export interface PaymentReceiver {
  cardNumber: string;
  cardHolder: string;
}

const KEY = 'instazamin_payment_receiver_v1';
const EVENT = 'iz:payment-receiver';
const CONFIG_SERVICE = 'payment_receiver_config';
const CONFIG_USERNAME = '__iz_config__';
const CONFIG_ADMIN_ID = 'ddcfe161-8086-481d-bb0c-942b99f26095';

const DEFAULT_RECEIVER: PaymentReceiver = {
  cardNumber: '',
  cardHolder: '',
};

function parseReceiver(value: unknown): PaymentReceiver {
  if (!value || typeof value !== 'object') return DEFAULT_RECEIVER;
  const obj = value as Partial<PaymentReceiver>;
  return {
    cardNumber: formatCardNumber(String(obj.cardNumber || '')),
    cardHolder: String(obj.cardHolder || '').trim().slice(0, 60),
  };
}

export function getPaymentReceiver(): PaymentReceiver {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_RECEIVER;
    return parseReceiver(JSON.parse(raw));
  } catch {
    return DEFAULT_RECEIVER;
  }
}

export function setPaymentReceiver(next: PaymentReceiver): void {
  const clean = parseReceiver(next);
  localStorage.setItem(KEY, JSON.stringify(clean));
  window.dispatchEvent(new Event(EVENT));
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function subscribePaymentReceiver(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

/** Barcha foydalanuvchilar uchun umumiy admin karta sozlamasini Supabase'dan o'qiydi. */
export async function fetchPaymentReceiver(): Promise<PaymentReceiver> {
  const local = getPaymentReceiver();
  if (!supabase) return local;
  try {
    const { data, error } = await supabase
      .from('payment_requests')
      .select('receipt_note')
      .eq('service_type', CONFIG_SERVICE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data?.receipt_note) return local;
    const remote = parseReceiver(JSON.parse(data.receipt_note));
    if (!remote.cardNumber) return local;
    if (remote.cardNumber !== local.cardNumber || remote.cardHolder !== local.cardHolder) {
      setPaymentReceiver(remote);
    }
    return remote;
  } catch {
    return local;
  }
}

/** Admin kiritgan karta ma'lumotini Supabase'ga saqlaydi (barcha foydalanuvchilarga darhol ko'rinadi). */
export async function savePaymentReceiver(next: PaymentReceiver): Promise<boolean> {
  const clean = parseReceiver(next);
  setPaymentReceiver(clean);
  if (!supabase) return false;
  const payload = JSON.stringify(clean);
  try {
    const { data: existing, error: findError } = await supabase
      .from('payment_requests')
      .select('id')
      .eq('service_type', CONFIG_SERVICE)
      .limit(1)
      .maybeSingle();
    if (findError) throw findError;
    if (existing?.id) {
      const { error } = await supabase
        .from('payment_requests')
        .update({ receipt_note: payload })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('payment_requests').insert({
        user_id: CONFIG_ADMIN_ID,
        username: CONFIG_USERNAME,
        service_type: CONFIG_SERVICE,
        amount_uzs: 0,
        receipt_note: payload,
        status: 'config',
      });
      if (error) throw error;
    }
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    // Supabase yozmasa ham localStorage keshida ishlaydi.
    return false;
  }
}

/** Admin karta sozlamasi o'zgarganda (boshqa qurilmadan ham) darhol yangilab turadi. */
export function subscribeRemotePaymentReceiver(onChange: () => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('iz-payment-receiver-config')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'payment_requests', filter: `service_type=eq.${CONFIG_SERVICE}` },
      () => void fetchPaymentReceiver().then(onChange)
    )
    .subscribe();
  return () => {
    void supabase?.removeChannel(channel);
  };
}

/** Yuklangan chek rasmini kichik JPEG data URL ga siqadi (Storage bucket talab qilmaydi). */
export async function compressReceiptImage(dataUrl: string, maxSize = 900): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || maxSize) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || maxSize) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return dataUrl;
  }
}

/** To'lov izohidan chek rasmiga ishora (data URL yoki havola) ajratib oladi. */
export function extractReceiptImage(note: string | null | undefined): string | null {
  if (!note) return null;
  const match = /Chek:\s*((?:data:image\/[a-zA-Z0-9.+-]+;base64,|https?:\/\/)[^\s|]+)/.exec(note);
  return match?.[1] || null;
}
