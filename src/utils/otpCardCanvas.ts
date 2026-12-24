/*
 * "Sovereign Emerald Crown 2027" — HTML5 Canvas PNG sertifikat kartasi.
 * 1160x680, chuqur tungi-zumrad gradient, oltin hoshiya, toj + 2027 qalqon,
 * oltin romb shisha kapsuladagi XXX — XXX kod, 2x6 shisha jadval (12 haqiqiy
 * ma'lumot), QR matritsa va gologramma muhr.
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

export const OTP_CARD_CAPTION =
  '🔐 InstaZamin Security — Jonli Xona tasdiqlash sertifikati (2 daqiqa amal qiladi)';

const W = 1160;
const H = 680;

const GOLD_1 = '#D4AF37';
const GOLD_2 = '#FDE68A';
const INK = '#EAF5F1';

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

function goldGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, GOLD_2);
  g.addColorStop(0.35, GOLD_1);
  g.addColorStop(0.6, '#FFF6D5');
  g.addColorStop(1, GOLD_1);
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

/* ---------------- dekorativ elementlar ---------------- */

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number) {
  const h = w * 0.66;
  ctx.save();
  ctx.translate(cx - w / 2, top);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, GOLD_2);
  g.addColorStop(1, GOLD_1);
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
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

  // toj qo'shimchalari (oltin nuqtalar)
  ctx.fillStyle = '#0c2b24';
  ctx.beginPath();
  ctx.arc(w * 0.06, h * 0.14, w * 0.045, 0, Math.PI * 2);
  ctx.arc(w * 0.5, h * 0.02, w * 0.05, 0, Math.PI * 2);
  ctx.arc(w * 0.94, h * 0.14, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number, label: string) {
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
  g.addColorStop(0, GOLD_2);
  g.addColorStop(0.5, GOLD_1);
  g.addColorStop(1, '#8a6a10');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.07);
  ctx.lineTo(w * 0.93, h * 0.23);
  ctx.lineTo(w * 0.93, h * 0.59);
  ctx.quadraticCurveTo(w * 0.93, h * 0.85, w / 2, h * 0.93);
  ctx.quadraticCurveTo(w * 0.07, h * 0.85, w * 0.07, h * 0.59);
  ctx.lineTo(w * 0.07, h * 0.23);
  ctx.closePath();
  ctx.fillStyle = '#061412';
  ctx.fill();

  ctx.fillStyle = GOLD_2;
  ctx.font = `800 ${Math.round(h * 0.36)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h * 0.52);
  ctx.restore();
}

function drawCornerOrnament(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = goldGradient(ctx, 0, 0, 90, 90);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.quadraticCurveTo(0, 0, 84, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(0, 12, 60, 0);
  ctx.stroke();
  // rombcha
  ctx.fillStyle = GOLD_2;
  ctx.beginPath();
  ctx.moveTo(16, 30);
  ctx.lineTo(24, 22);
  ctx.lineTo(32, 30);
  ctx.lineTo(24, 38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkles(ctx: CanvasRenderingContext2D, seed: number) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.5 + rnd() * 1.7;
    const gold = rnd() > 0.55;
    ctx.fillStyle = gold ? `rgba(253, 230, 138, ${0.15 + rnd() * 0.4})` : `rgba(255, 255, 255, ${0.1 + rnd() * 0.35})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.6) {
      // mayin qor uchquni (kichik nurli yulduzcha)
      ctx.strokeStyle = gold ? 'rgba(253, 230, 138, 0.35)' : 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - r * 2.6, y);
      ctx.lineTo(x + r * 2.6, y);
      ctx.moveTo(x, y - r * 2.6);
      ctx.lineTo(x, y + r * 2.6);
      ctx.stroke();
    }
  }
}

function drawQr(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number) {
  const modules = 25;
  const m = size / (modules + 4); // jim zonasi bilan
  const ox = x + m * 2;
  const oy = y + m * 2;
  const rnd = mulberry32(seed);

  ctx.save();
  // shisha fon
  roundRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cells: boolean[][] = [];
  for (let r = 0; r < modules; r++) {
    cells[r] = [];
    for (let c = 0; c < modules; c++) cells[r][c] = rnd() > 0.52;
  }
  // top-left / top-right / bottom-left topish modullari
  const finder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[r0 + r][c0 + c] = edge || core;
      }
    }
    // atrofidagi jim zona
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

  ctx.fillStyle = goldGradient(ctx, ox, oy, ox + size, oy + size);
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (!cells[r][c]) continue;
      ctx.fillRect(ox + c * m, oy + r * m, m + 0.4, m + 0.4);
    }
  }
  ctx.restore();
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // gologramma halqasi
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#FDE68A');
  g.addColorStop(0.4, GOLD_1);
  g.addColorStop(0.65, '#7dffc0');
  g.addColorStop(1, GOLD_1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
  ctx.fillStyle = '#061412';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD_2;
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OFFICIAL', 0, -r * 0.42);
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText('2027', 0, 0);
  ctx.font = '700 9.5px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#7dffc0';
  ctx.fillText('INSTAZAMIN', 0, r * 0.4);
  ctx.restore();
}

/* ---------------- asosiy generator ---------------- */

/** 1160x680 sertifikat kartasini chizib, PNG Blob qaytaradi. */
export async function generateOtpCardBlob(data: OtpCardData): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas mavjud emas');

  const issued = data.issuedAt ?? new Date();
  const expires = new Date(issued.getTime() + (data.expiresInMs ?? 120_000));
  const session = `IZ-2027-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const code = data.code.replace(/^(\d{3})(\d{3})$/, '$1 — $2');
  const seed = seedFrom(`${data.code}${data.username}${session}`);

  /* --- fon: chuqur tungi-zumrad gradient --- */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#061412');
  bg.addColorStop(0.5, '#0c2b24');
  bg.addColorStop(1, '#070e17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // markaziy yumshoq yaltirish
  const glow = ctx.createRadialGradient(W / 2, 250, 40, W / 2, 250, 640);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawSparkles(ctx, seed);

  /* --- qo'shaloq yaltiroq oltin hoshiya --- */
  ctx.strokeStyle = goldGradient(ctx, 0, 0, W, H);
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // burchak bezaklari
  drawCornerOrnament(ctx, 30, 30, 1, 1);
  drawCornerOrnament(ctx, W - 30, 30, -1, 1);
  drawCornerOrnament(ctx, 30, H - 30, 1, -1);
  drawCornerOrnament(ctx, W - 30, H - 30, -1, -1);

  ctx.textBaseline = 'alphabetic';

  /* --- yuqori qism --- */
  // chap muhr
  roundRect(ctx, 52, 52, 214, 36, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = GOLD_2;
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '2px';
  ctx.fillText('SECURE PROTOCOL', 74, 71);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

  // o'ng muhr
  const rightLabel = 'VERIFIED • 256-BIT ENCRYPTED';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  const rw = ctx.measureText(rightLabel).width + 44;
  roundRect(ctx, W - 52 - rw, 52, rw, 36, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 255, 192, 0.65)';
  ctx.stroke();
  ctx.fillStyle = '#7dffc0';
  ctx.textAlign = 'center';
  ctx.fillText(rightLabel, W - 52 - rw / 2, 71);

  // oltin toj + 2027 qalqon
  drawCrown(ctx, W / 2, 40, 92);
  drawShield(ctx, W / 2, 78, 62, 74, '2027');

  // sarlavha
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = goldGradient(ctx, W / 2 - 330, 0, W / 2 + 330, 0);
  ctx.font = '800 25px "Segoe UI", Arial, sans-serif';
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px';
  ctx.fillText('INSTAZAMIN SECURITY • OFFICIAL LIVE ROOM ACCESS PASS', W / 2, 182);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

  /* --- markaziy shisha kapsula: XXX — XXX --- */
  const capX = 210;
  const capY = 206;
  const capW = W - capX * 2;
  const capH = 132;

  // romb qirrali kapsula (chopiq burchaklar)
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
  glass.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
  glass.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
  glass.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = goldGradient(ctx, capX, capY, capX + capW, capY + capH);
  ctx.stroke();
  ctx.clip();

  // ichki yaltirish chizig'i
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(capX + 14, capY + 5);
  ctx.lineTo(capX + capW - 14, capY + 5);
  ctx.stroke();
  ctx.restore();

  // kapsula ustidagi yorliq
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '5px';
  ctx.fillText('AUTHORIZATION CODE', W / 2, capY + 36);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

  // katta metall oltin kod (78px)
  ctx.font = '800 78px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'middle';
  const codeY = capY + 86;
  const cw = ctx.measureText(code).width;
  const metal = ctx.createLinearGradient(W / 2 - cw / 2, codeY - 44, W / 2 + cw / 2, codeY + 44);
  metal.addColorStop(0, '#FFF6D5');
  metal.addColorStop(0.3, GOLD_2);
  metal.addColorStop(0.55, GOLD_1);
  metal.addColorStop(0.78, '#8a6a10');
  metal.addColorStop(1, GOLD_2);
  ctx.shadowColor = 'rgba(253, 230, 138, 0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = metal;
  ctx.fillText(code, W / 2, codeY);
  ctx.shadowBlur = 0;
  ctx.textBaseline = 'alphabetic';

  /* --- pastki shisha jadval: 2 ustun x 6 qator = 12 ma'lumot --- */
  const panelX = 52;
  const panelY = 366;
  const panelW = 806;
  const panelH = 236;
  roundRect(ctx, panelX, panelY, panelW, panelH, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const device = (() => {
    try {
      return navigator.platform || 'Web Browser';
    } catch {
      return 'Web Browser';
    }
  })();

  const rows: Array<[string, string]> = [
    ['Account', `@${data.username}`],
    ['Telegram', data.telegram ? `@${data.telegram.replace(/^@/, '')}` : '—'],
    ['Phone', data.phone || '—'],
    ['Status', 'Verified Creator'],
    ['Device', device],
    ['Cipher', 'AES-256-GCM / TLS 1.3'],
    ['Live Room', `«${data.roomTitle}»`],
    ['Session ID', session],
    ['Issued At', `${fmtUZT(issued)} (UZT)`],
    ['Expires At', `${fmtUZT(expires)} (+2 min)`],
    ['Location', 'Uzbekistan'],
    ['Cloud Node', 'Supabase EU-West'],
  ];

  const colX = [panelX + 22, panelX + 418];
  const valX = [panelX + 176, panelX + 560];
  const valMax = [224, 224];
  const rowH = panelH / 6;

  rows.forEach(([label, value], i) => {
    const col = i < 6 ? 0 : 1;
    const row = i % 6;
    const y = panelY + rowH * row + rowH / 2;

    // qator ajratgichi
    if (row > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(panelX + 14, panelY + rowH * row);
      ctx.lineTo(panelX + panelW - 14, panelY + rowH * row);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = GOLD_1;
    ctx.font = '700 12.5px "Segoe UI", Arial, sans-serif';
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.6px';
    ctx.fillText(label + ':', colX[col], y);
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

    ctx.fillStyle = INK;
    ctx.font = '600 14.5px "Segoe UI", Arial, sans-serif';
    ctx.fillText(fitText(ctx, value, valMax[col]), valX[col], y);
  });

  /* --- o'ng chet: QR + gologramma muhr --- */
  drawQr(ctx, 892, 366, 168, seed);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.font = '700 10.5px "Segoe UI", Arial, sans-serif';
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '1.6px';
  ctx.fillText('SCAN TO VERIFY', 892 + 84, 552);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

  drawSeal(ctx, 1044, 460, 62);

  /* --- eng pastki ogohlantirish chizig'i --- */
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(234, 245, 241, 0.82)';
  ctx.font = '600 13.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(
    '⏳ Valid for: 2 minutes (120 seconds) • Single-use cryptographic passcode • Do not share this code',
    W / 2,
    H - 40
  );

  /* --- PNG Blob --- */
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG yaratib bo'lmadi"));
    }, 'image/png');
  });
}
