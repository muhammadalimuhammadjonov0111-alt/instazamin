/**
 * Demo rasmlarni Wikimedia Commons'dan yuklash.
 * Ishlatish: node scripts/fetch-demo-images.js
 * (Haqiqiy o'zbekcha suratlar; Commons litsenziyalari - CC/PD.)
 */
const fs = require('node:fs');
const path = require('node:path');

const JOBS = [
  { query: 'Tashkent city view', out: 'public/mock/auth-1.jpg' },
  { query: 'Uzbek plov osh', out: 'public/mock/auth-2.jpg' },
  { query: 'Registan Samarkand', out: 'uploads/seed/post-registan.jpg' },
  { query: 'Tashkent Metro', out: 'uploads/seed/post-metro.jpg' },
  { query: 'Bukhara old town', out: 'uploads/seed/post-bukhara.jpg' },
  { query: 'Khiva Ichon Qala', out: 'uploads/seed/post-khiva.jpg' },
  { query: 'Chimgan mountains', out: 'uploads/seed/post-chimgan.jpg' },
  { query: 'Uzbek tea bread', out: 'uploads/seed/post-tea.jpg' },
  { query: 'Uzbek plov osh', out: 'uploads/seed/post-plov.jpg' },
  { query: 'Uzbekistan bazaar', out: 'uploads/seed/post-bazaar.jpg' },
  { query: 'Uzbekistan street', out: 'uploads/seed/post-street.jpg' },
  { query: 'Uzbek dance costume', out: 'uploads/seed/post-dance.jpg' },
];

async function grab({ query, out }) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search' +
    `&gsrsearch=${encodeURIComponent('filetype:bitmap ' + query)}` +
    '&gsrlimit=10&gsrnamespace=6&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=1000&format=json';
  const res = await fetch(url, { headers: { 'User-Agent': 'InstaZamin-demo/1.0 (local demo)' } });
  const json = await res.json();
  const pages = Object.values(json.query?.pages || {});
  const page = pages.find((p) => {
    const info = p.imageinfo?.[0];
    return info && /jpeg/i.test(info.mime || '') && info.thumburl;
  });
  if (!page) {
    console.log('TOPILMADI:', query);
    return;
  }
  const info = page.imageinfo[0];
  const img = await fetch(info.thumburl, { headers: { 'User-Agent': 'InstaZamin-demo/1.0 (local demo)' } });
  const buf = Buffer.from(await img.arrayBuffer());
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  console.log('OK:', query, '->', out, `(${page.title})`);
}

(async () => {
  for (const job of JOBS) {
    try {
      await grab(job);
    } catch (err) {
      console.log('XATO:', job.query, err.message);
    }
  }
})();
