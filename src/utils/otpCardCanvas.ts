/*
 * InstaZamin 2027 — HTML5 Canvas PNG tasdiqlash sertifikati.
 * 1160x680 premium karta. Har safar 6 ta dizayn mavzusidan biri
 * ketma-ket (navbat bilan) tanlanadi va chiziladi.
 */

export interface OtpCardData {
  /** 6 xonali tasdiqlash kodi (XXX — XXX ko'rinishida chiziladi). */
  code: string;
  username: string;
  telegram?: string | null;
  phone?: string | null;
  roomTitle: string;
  issuedAt?: Date;
  /** Kod amal qilish muddati (default 2 daqiqa). */
  expiresInMs?: number;
}

export interface CardTheme {
  id: string;
  name: string;
  bg: [string, string, string];
  glow: string;
  frameA: string;
  frameB: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  text: string;
  muted: string;
  code: string;
  capsuleA: string;
  capsuleB: string;
  capsuleC: string;
  capsuleBorder: string;
  panelBg: string;
  panelBorder: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  qrBg: string;
  qrStroke: string;
  qrCellA: string;
  qrCellB: string;
  sealInner: string;
  sealAccent: string;
  watermark: string;
  sparkA: string;
  sparkB: string;
}

export const CARD_THEMES: CardTheme[] = [
  {
    id: '01',
    name: 'Emerald & 24K Gold',
    bg: ['#061814', '#0e3329', '#071312'],
    glow: 'rgba(212, 175, 55, 0.16)',
    frameA: '#FDE68A',
    frameB: '#D4AF37',
    accent: '#D4AF37',
    accentSoft: '#FDE68A',
    accentText: '#FDE68A',
    text: '#F6FBF8',
    muted: '#B9D4C8',
    code: '#FFF8DC',
    capsuleA: 'rgba(255,255,255,0.12)',
    capsuleB: 'rgba(255,255,255,0.05)',
    capsuleC: 'rgba(212,175,55,0.10)',
    capsuleBorder: 'rgba(253,230,138,0.75)',
    panelBg: 'rgba(255,255,255,0.045)',
    panelBorder: 'rgba(212,175,55,0.28)',
    chipBg: 'rgba(255,255,255,0.05)',
    chipBorder: 'rgba(212,175,55,0.70)',
    chipText: '#FDE68A',
    qrBg: 'rgba(255,255,255,0.05)',
    qrStroke: 'rgba(212,175,55,0.55)',
    qrCellA: '#FDE68A',
    qrCellB: '#D4AF37',
    sealInner: '#061412',
    sealAccent: '#7dffc0',
    watermark: 'rgba(253,230,138,0.05)',
    sparkA: 'rgba(253,230,138,0.55)',
    sparkB: 'rgba(255,255,255,0.35)',
  },
  {
    id: '02',
    name: 'Obsidian & Electric Cyan',
    bg: ['#07090e', '#111827', '#05070b'],
    glow: 'rgba(6, 182, 212, 0.18)',
    frameA: '#67E8F9',
    frameB: '#06B6D4',
    accent: '#06B6D4',
    accentSoft: '#67E8F9',
    accentText: '#A5F3FC',
    text: '#F3FAFF',
    muted: '#9FB4C9',
    code: '#ECFEFF',
    capsuleA: 'rgba(103,232,249,0.10)',
    capsuleB: 'rgba(255,255,255,0.04)',
    capsuleC: 'rgba(6,182,212,0.12)',
    capsuleBorder: 'rgba(103,232,249,0.72)',
    panelBg: 'rgba(255,255,255,0.04)',
    panelBorder: 'rgba(6,182,212,0.30)',
    chipBg: 'rgba(6,182,212,0.06)',
    chipBorder: 'rgba(103,232,249,0.62)',
    chipText: '#A5F3FC',
    qrBg: 'rgba(6,182,212,0.05)',
    qrStroke: 'rgba(103,232,249,0.55)',
    qrCellA: '#A5F3FC',
    qrCellB: '#06B6D4',
    sealInner: '#0a1018',
    sealAccent: '#67E8F9',
    watermark: 'rgba(103,232,249,0.05)',
    sparkA: 'rgba(103,232,249,0.55)',
    sparkB: 'rgba(255,255,255,0.35)',
  },
  {
    id: '03',
    name: 'Royal Midnight & Rose Gold',
    bg: ['#090d1f', '#162044', '#0b1020'],
    glow: 'rgba(229, 169, 156, 0.18)',
    frameA: '#F9D5CE',
    frameB: '#E5A99C',
    accent: '#E5A99C',
    accentSoft: '#F9D5CE',
    accentText: '#F9D5CE',
    text: '#FFF7F5',
    muted: '#D7C7D8',
    code: '#FFF1EE',
    capsuleA: 'rgba(249,213,206,0.10)',
    capsuleB: 'rgba(255,255,255,0.04)',
    capsuleC: 'rgba(229,169,156,0.12)',
    capsuleBorder: 'rgba(249,213,206,0.72)',
    panelBg: 'rgba(255,255,255,0.04)',
    panelBorder: 'rgba(229,169,156,0.30)',
    chipBg: 'rgba(229,169,156,0.06)',
    chipBorder: 'rgba(249,213,206,0.60)',
    chipText: '#F9D5CE',
    qrBg: 'rgba(229,169,156,0.05)',
    qrStroke: 'rgba(249,213,206,0.55)',
    qrCellA: '#F9D5CE',
    qrCellB: '#E5A99C',
    sealInner: '#12162a',
    sealAccent: '#F9D5CE',
    watermark: 'rgba(249,213,206,0.05)',
    sparkA: 'rgba(249,213,206,0.55)',
    sparkB: 'rgba(255,255,255,0.35)',
  },
  {
    id: '04',
    name: 'Brushed Titanium & Mint',
    bg: ['#d8dee6', '#f1f5f9', '#cfd8e3'],
    glow: 'rgba(16, 185, 129, 0.12)',
    frameA: '#34D399',
    frameB: '#059669',
    accent: '#059669',
    accentSoft: '#10B981',
    accentText: '#065F46',
    text: '#0F172A',
    muted: '#475569',
    code: '#0F172A',
    capsuleA: 'rgba(255,255,255,0.78)',
    capsuleB: 'rgba(255,255,255,0.55)',
    capsuleC: 'rgba(16,185,129,0.10)',
    capsuleBorder: 'rgba(5,150,105,0.55)',
    panelBg: 'rgba(255,255,255,0.55)',
    panelBorder: 'rgba(5,150,105,0.22)',
    chipBg: 'rgba(255,255,255,0.62)',
    chipBorder: 'rgba(5,150,105,0.42)',
    chipText: '#065F46',
    qrBg: 'rgba(255,255,255,0.72)',
    qrStroke: 'rgba(5,150,105,0.45)',
    qrCellA: '#059669',
    qrCellB: '#0F766E',
    sealInner: '#eef5f2',
    sealAccent: '#059669',
    watermark: 'rgba(15,23,42,0.05)',
    sparkA: 'rgba(16,185,129,0.35)',
    sparkB: 'rgba(15,23,42,0.10)',
  },
  {
    id: '05',
    name: 'Samarkand Turquoise & Gold',
    bg: ['#062838', '#0d4b63', '#06222f'],
    glow: 'rgba(245, 158, 11, 0.16)',
    frameA: '#FDE68A',
    frameB: '#F59E0B',
    accent: '#F59E0B',
    accentSoft: '#FDE68A',
    accentText: '#FDE68A',
    text: '#F7FBFF',
    muted: '#BBD7E2',
    code: '#FFF8DB',
    capsuleA: 'rgba(255,255,255,0.10)',
    capsuleB: 'rgba(255,255,255,0.04)',
    capsuleC: 'rgba(245,158,11,0.10)',
    capsuleBorder: 'rgba(253,230,138,0.72)',
    panelBg: 'rgba(255,255,255,0.045)',
    panelBorder: 'rgba(245,158,11,0.28)',
    chipBg: 'rgba(255,255,255,0.05)',
    chipBorder: 'rgba(253,230,138,0.58)',
    chipText: '#FDE68A',
    qrBg: 'rgba(255,255,255,0.05)',
    qrStroke: 'rgba(253,230,138,0.55)',
    qrCellA: '#FDE68A',
    qrCellB: '#F59E0B',
    sealInner: '#082733',
    sealAccent: '#67E8F9',
    watermark: 'rgba(253,230,138,0.05)',
    sparkA: 'rgba(253,230,138,0.55)',
    sparkB: 'rgba(255,255,255,0.35)',
  },
  {
    id: '06',
    name: 'Crimson & Ruby Stealth',
    bg: ['#1a060b', '#360c16', '#120508'],
    glow: 'rgba(244, 63, 94, 0.18)',
    frameA: '#FDA4AF',
    frameB: '#F43F5E',
    accent: '#F43F5E',
    accentSoft: '#FDA4AF',
    accentText: '#FECDD3',
    text: '#FFF5F6',
    muted: '#E7C2C8',
    code: '#FFF1F2',
    capsuleA: 'rgba(253,164,175,0.10)',
    capsuleB: 'rgba(255,255,255,0.04)',
    capsuleC: 'rgba(244,63,94,0.12)',
    capsuleBorder: 'rgba(253,164,175,0.72)',
    panelBg: 'rgba(255,255,255,0.04)',
    panelBorder: 'rgba(244,63,94,0.30)',
    chipBg: 'rgba(244,63,94,0.06)',
    chipBorder: 'rgba(253,164,175,0.58)',
    chipText: '#FECDD3',
    qrBg: 'rgba(244,63,94,0.05)',
    qrStroke: 'rgba(253,164,175,0.55)',
    qrCellA: '#FECDD3',
    qrCellB: '#F43F5E',
    sealInner: '#1a080c',
    sealAccent: '#FDA4AF',
    watermark: 'rgba(253,164,175,0.05)',
    sparkA: 'rgba(253,164,175,0.55)',
    sparkB: 'rgba(255,255,255,0.30)',
  },
];

export interface OtpCardResult {
  blob: Blob;
  theme: CardTheme;
  themeIndex: number;
  caption: string;
}

export const OTP_CARD_CAPTION =
  '🔐 InstaZamin Security — Jonli Xona tasdiqlash sertifikati (2 daqiqa amal qiladi)';

export function buildOtpCaption(theme: CardTheme): string {
  return [
    '🔐 InstaZamin Security — Jonli Xona tasdiqlash sertifikati (2 daqiqa amal qiladi)',
    `🎨 Theme: ${theme.id} | ${theme.name}`,
  ].join('\n');
}

const W = 1160;
const H = 680;
const THEME_KEY = 'instazamin_otp_theme_idx_v1';

function pickThemeIndex(): number {
  let idx = 0;
  try {
    const raw = localStorage.getItem(THEME_KEY);
    idx = raw === null ? Math.floor(Math.random() * CARD_THEMES.length) : Number(raw);
  } catch {
    idx = Math.floor(Math.random() * CARD_THEMES.length);
  }
  if (!Number.isFinite(idx)) idx = 0;
  const current = ((Math.floor(idx) % CARD_THEMES.length) + CARD_THEMES.length) % CARD_THEMES.length;
  try {
    localStorage.setItem(THEME_KEY, String((current + 1) % CARD_THEMES.length));
  } catch {}
  return current;
}

/** Barqaror tasodifiy (seeded) generator — har xil kodda har xil naqsh. */
function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function linear(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, a: string, b: string, c?: string) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, a);
  g.addColorStop(c ? 0.5 : 1, b);
  if (c) g.addColorStop(1, c);
  return g;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
  return s + '…';
}

/** O'zbekiston vaqti (UZT, UTC+5): dd.MM.yyyy HH:mm */
function fmtUZT(d: Date): string {
  const uzt = new Date(d.getTime() + 5 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(uzt.getUTCDate())}.${p(uzt.getUTCMonth() + 1)}.${uzt.getUTCFullYear()} ${p(
    uzt.getUTCHours()
  )}:${p(uzt.getUTCMinutes())}`;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
}

/* ---------------- dekorativ elementlar ---------------- */

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, t: CardTheme) {
  const h = w * 0.66;
  ctx.save();
  ctx.translate(cx - w / 2, top);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, t.frameA);
  g.addColorStop(1, t.frameB);
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.92);
  ctx.lineTo(w * 0.06, h * 0.16);
  ctx.lineTo(w * 0.26, h * 0.52);
  ctx.lineTo(w * 0.5, h * 0.02);
  ctx.lineTo(w * 0.74, h * 0.52);
  ctx.lineTo(w * 0.94, h * 0.16);
  ctx.lineTo(w, h * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(0, h * 0.94, w, h * 0.16);
  ctx.fillStyle = t.sealInner;
  ctx.beginPath();
  ctx.arc(w * 0.06, h * 0.14, w * 0.045, 0, Math.PI * 2);
  ctx.arc(w * 0.5, h * 0.02, w * 0.05, 0, Math.PI * 2);
  ctx.arc(w * 0.94, h * 0.14, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number, label: string, t: CardTheme) {
  ctx.save();
  ctx.translate(cx - w / 2, top);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w, h * 0.2);
  ctx.lineTo(w, h * 0.6);
  ctx.quadraticCurveTo(w, h * 0.9, w / 2, h);
  ctx.quadraticCurveTo(0, h * 0.9, 0, h * 0.6);
  ctx.lineTo(0, h * 0.2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, t.frameA);
  g.addColorStop(0.5, t.frameB);
  g.addColorStop(1, t.accent);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.07);
  ctx.lineTo(w * 0.93, h * 0.23);
  ctx.lineTo(w * 0.93, h * 0.59);
  ctx.quadraticCurveTo(w * 0.93, h * 0.85, w / 2, h * 0.93);
  ctx.quadraticCurveTo(w * 0.07, h * 0.85, w * 0.07, h * 0.59);
  ctx.lineTo(w * 0.07, h * 0.23);
  ctx.closePath();
  ctx.fillStyle = t.sealInner;
  ctx.fill();
  ctx.fillStyle = t.frameA;
  ctx.font = `800 ${Math.round(h * 0.36)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h * 0.52);
  ctx.restore();
}

function drawCornerOrnament(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, t: CardTheme) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = linear(ctx, 0, 0, 90, 90, t.frameA, t.frameB, t.accentSoft);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.quadraticCurveTo(0, 0, 84, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(0, 12, 60, 0);
  ctx.stroke();
  ctx.fillStyle = t.accentSoft;
  ctx.beginPath();
  ctx.moveTo(16, 30);
  ctx.lineTo(24, 22);
  ctx.lineTo(32, 30);
  ctx.lineTo(24, 38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkles(ctx: CanvasRenderingContext2D, seed: number, t: CardTheme) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.5 + rnd() * 1.7;
    const gold = rnd() > 0.55;
    ctx.fillStyle = gold ? t.sparkA : t.sparkB;
    ctx.globalAlpha = gold ? 0.45 + rnd() * 0.35 : 0.25 + rnd() * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.6) {
      ctx.strokeStyle = gold ? t.sparkA : t.sparkB;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - r * 2.6, y);
      ctx.lineTo(x + r * 2.6, y);
      ctx.moveTo(x, y - r * 2.6);
      ctx.lineTo(x, y + r * 2.6);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawQr(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number, t: CardTheme) {
  const modules = 25;
  const m = size / (modules + 4);
  const ox = x + m * 2;
  const oy = y + m * 2;
  const rnd = mulberry32(seed);
  ctx.save();
  roundRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = t.qrBg;
  ctx.fill();
  ctx.strokeStyle = t.qrStroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cells: boolean[][] = [];
  for (let r = 0; r < modules; r++) {
    cells[r] = [];
    for (let c = 0; c < modules; c++) cells[r][c] = rnd() > 0.52;
  }
  const finder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[r0 + r][c0 + c] = edge || core;
      }
    }
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr >= 0 && rr < modules && cc >= 0 && cc < modules && (r === -1 || r === 7 || c === -1 || c === 7)) {
          cells[rr][cc] = false;
        }
      }
    }
  };
  finder(0, 0);
  finder(0, modules - 7);
  finder(modules - 7, 0);

  ctx.fillStyle = linear(ctx, ox, oy, ox + size, oy + size, t.qrCellA, t.qrCellB);
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (!cells[r][c]) continue;
      ctx.fillRect(ox + c * m, oy + r * m, m + 0.4, m + 0.4);
    }
  }
  ctx.restore();
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: CardTheme) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, t.frameA);
  g.addColorStop(0.45, t.frameB);
  g.addColorStop(0.72, t.sealAccent);
  g.addColorStop(1, t.frameB);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
  ctx.fillStyle = t.sealInner;
  ctx.fill();
  ctx.strokeStyle = t.frameA;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.accentSoft;
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OFFICIAL', 0, -r * 0.42);
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText('2027', 0, 0);
  ctx.font = '700 9.5px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = t.sealAccent;
  ctx.fillText('INSTAZAMIN', 0, r * 0.4);
  ctx.restore();
}

/* ---------------- asosiy generator ---------------- */

/** 1160x680 sertifikat kartasini chizib, PNG Blob + theme ma'lumotini qaytaradi. */
export async function generateOtpCardBlob(data: OtpCardData): Promise<OtpCardResult> {
  const themeIndex = pickThemeIndex();
  const t = CARD_THEMES[themeIndex];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas mavjud emas');

  const issued = data.issuedAt ?? new Date();
  const expires = new Date(issued.getTime() + (data.expiresInMs ?? 120_000));
  const session = `IZ-2027-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const code = data.code.replace(/^(\d{3})(\d{3})$/, '$1 — $2');
  const seed = seedFrom(`${data.code}${data.username}${session}${t.id}`);

  /* --- fon --- */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, t.bg[0]);
  bg.addColorStop(0.5, t.bg[1]);
  bg.addColorStop(1, t.bg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 250, 40, W / 2, 250, 640);
  glow.addColorStop(0, t.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawSparkles(ctx, seed, t);

  /* --- watermark --- */
  ctx.save();
  ctx.translate(W / 2, H / 2 + 20);
  ctx.rotate(-0.18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.watermark;
  ctx.font = '800 86px Georgia, "Times New Roman", serif';
  ctx.fillText('INSTAZAMIN', 0, -20);
  ctx.font = '700 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OFFICIAL SECURITY PASS 2027', 0, 44);
  ctx.restore();

  /* --- hoshiya --- */
  ctx.strokeStyle = linear(ctx, 0, 0, W, H, t.frameA, t.frameB, t.frameA);
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = t.accentSoft;
  ctx.globalAlpha = 0.75;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.globalAlpha = 1;

  drawCornerOrnament(ctx, 30, 30, 1, 1, t);
  drawCornerOrnament(ctx, W - 30, 30, -1, 1, t);
  drawCornerOrnament(ctx, 30, H - 30, 1, -1, t);
  drawCornerOrnament(ctx, W - 30, H - 30, -1, -1, t);

  /* --- yuqori chap chip --- */
  roundRect(ctx, 52, 52, 214, 36, 18);
  ctx.fillStyle = t.chipBg;
  ctx.fill();
  ctx.strokeStyle = t.chipBorder;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = t.chipText;
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  setLetterSpacing(ctx, '2px');
  ctx.fillText('SECURE PROTOCOL', 74, 71);
  setLetterSpacing(ctx, '0px');

  /* --- yuqori o'ng chip --- */
  const rightLabel = 'VERIFIED • 256-BIT ENCRYPTED';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  const rw = ctx.measureText(rightLabel).width + 44;
  roundRect(ctx, W - 52 - rw, 52, rw, 36, 18);
  ctx.fillStyle = t.chipBg;
  ctx.fill();
  ctx.strokeStyle = t.qrStroke;
  ctx.stroke();
  ctx.fillStyle = t.sealAccent;
  ctx.textAlign = 'center';
  ctx.fillText(rightLabel, W - 52 - rw / 2, 71);

  /* --- toj + 2027 --- */
  drawCrown(ctx, W / 2, 40, 92, t);
  drawShield(ctx, W / 2, 78, 62, 74, '2027', t);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = linear(ctx, W / 2 - 330, 0, W / 2 + 330, 0, t.frameA, t.frameB, t.frameA);
  ctx.font = '800 25px "Segoe UI", Arial, sans-serif';
  setLetterSpacing(ctx, '3px');
  ctx.fillText('INSTAZAMIN 2027', W / 2, 176);
  ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
  setLetterSpacing(ctx, '2px');
  ctx.fillStyle = t.accentText;
  ctx.fillText('INSTAZAMIN SECURITY • OFFICIAL LIVE ROOM ACCESS PASS', W / 2, 202);
  setLetterSpacing(ctx, '0px');

  /* --- markaziy kapsula: XXX — XXX --- */
  const capX = 210;
  const capY = 220;
  const capW = W - capX * 2;
  const capH = 132;
  ctx.save();
  ctx.beginPath();
  const notch = 26;
  ctx.moveTo(capX + notch, capY);
  ctx.lineTo(capX + capW - notch, capY);
  ctx.lineTo(capX + capW, capY + capH / 2);
  ctx.lineTo(capX + capW - notch, capY + capH);
  ctx.lineTo(capX + notch, capY + capH);
  ctx.lineTo(capX, capY + capH / 2);
  ctx.closePath();
  const glass = ctx.createLinearGradient(capX, capY, capX, capY + capH);
  glass.addColorStop(0, t.capsuleA);
  glass.addColorStop(0.5, t.capsuleB);
  glass.addColorStop(1, t.capsuleC);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = t.capsuleBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = t.muted;
  ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
  setLetterSpacing(ctx, '4px');
  ctx.fillText('AUTHORIZATION CODE', W / 2, capY + 34);
  setLetterSpacing(ctx, '0px');

  ctx.fillStyle = t.code;
  ctx.font = '800 72px "Segoe UI", Arial, sans-serif';
  setLetterSpacing(ctx, '10px');
  ctx.fillText(code, W / 2, capY + 102);
  setLetterSpacing(ctx, '0px');

  /* --- pastki ma'lumotlar paneli --- */
  const panelX = 52;
  const panelY = 392;
  const panelW = 736;
  const panelH = 214;
  roundRect(ctx, panelX, panelY, panelW, panelH, 18);
  ctx.fillStyle = t.panelBg;
  ctx.fill();
  ctx.strokeStyle = t.panelBorder;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const leftX = panelX + 28;
  const midX = panelX + 392;
  const rowY = [432, 462, 492, 522, 552, 582];
  const labelFont = '700 12px "Segoe UI", Arial, sans-serif';
  const valueFont = '600 15px "Segoe UI", Arial, sans-serif';

  const drawField = (label: string, value: string, x: number, y: number, max: number) => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = t.muted;
    ctx.font = labelFont;
    ctx.fillText(label.toUpperCase(), x, y - 14);
    ctx.fillStyle = t.text;
    ctx.font = valueFont;
    ctx.fillText(fitText(ctx, value, max), x, y);
  };

  drawField('Account', `@${data.username || 'user'}`, leftX, rowY[0], 300);
  drawField('Telegram', data.telegram ? `@${data.telegram.replace(/^@/, '')}` : '—', leftX, rowY[1], 300);
  drawField('Phone', data.phone || '—', leftX, rowY[2], 300);
  drawField('Live Room', data.roomTitle || '—', leftX, rowY[3], 300);
  drawField('Location', 'Uzbekistan', leftX, rowY[4], 300);
  drawField('Cloud Node', 'Supabase EU-West', leftX, rowY[5], 300);

  drawField('Verified Creator', '@mr_zaminov', midX, rowY[0], 300);
  drawField('Issued At', fmtUZT(issued), midX, rowY[1], 300);
  drawField('Expires At (+2 min)', fmtUZT(expires), midX, rowY[2], 300);
  drawField('Session ID', session, midX, rowY[3], 300);
  drawField('Theme', `${t.id} | ${t.name}`, midX, rowY[4], 300);
  drawField('Protocol', '256-BIT ENCRYPTED PASS', midX, rowY[5], 300);

  /* --- QR + seal --- */
  const qrSize = 150;
  const qrX = W - 52 - qrSize;
  const qrY = 404;
  drawQr(ctx, qrX, qrY, qrSize, seed ^ 0xa5a5, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = t.muted;
  ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
  setLetterSpacing(ctx, '2px');
  ctx.fillText('SCAN TO VERIFY', qrX + qrSize / 2, qrY + qrSize + 24);
  setLetterSpacing(ctx, '0px');

  drawSeal(ctx, qrX + qrSize / 2, qrY + qrSize + 88, 44, t);

  /* --- footer --- */
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = t.muted;
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Valid for: 2 minutes (120 seconds) • Single-use cryptographic passcode • Do not share this code', W / 2, H - 34);

  ctx.fillStyle = t.accentSoft;
  ctx.globalAlpha = 0.35;
  ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('INSTAZAMIN SECURITY', W / 2, H - 16);
  ctx.globalAlpha = 1;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('Sertifikat yaratilmadi'));
        return;
      }
      resolve(b);
    }, 'image/png');
  });

  return {
    blob,
    theme: t,
    themeIndex,
    caption: buildOtpCaption(t),
  };
}
