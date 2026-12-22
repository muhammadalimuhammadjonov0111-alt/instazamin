/** Chat uchun animatsiyalangan "GIF" kolleksiyasi (ichki SVG animatsiyalar). */
const svg = (body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${body}</svg>`
  )}`;

export interface GifItem {
  key: string;
  label: string;
  url: string;
}

export const GIFS: GifItem[] = [
  {
    key: 'heart',
    label: 'Sevgi',
    url: svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff4d6d"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>
<style>@keyframes b{0%,100%{transform:scale(1)}25%{transform:scale(1.16)}45%{transform:scale(.95)}65%{transform:scale(1.08)}} .p{transform-origin:60px 60px;animation:b 1s ease-in-out infinite}</style>
<g class="p"><path d="M60 98C36 80 16 64 16 44a23 23 0 0 1 44-8 23 23 0 0 1 44 8c0 20-20 36-44 54z" fill="url(#g)"/></g>`),
  },
  {
    key: 'flame',
    label: 'Olov',
    url: svg(`<defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#ef4444"/><stop offset=".6" stop-color="#fb923c"/><stop offset="1" stop-color="#facc15"/></linearGradient></defs>
<style>@keyframes f{0%,100%{transform:scale(1) rotate(-2deg)}50%{transform:scale(1.1) rotate(3deg)}} .p{transform-origin:60px 90px;animation:f .7s ease-in-out infinite}</style>
<g class="p"><path d="M60 14c12 22 30 30 30 52a30 30 0 1 1-60 0c0-12 6-22 15-30 1 10 7 15 11 17-5-16-1-28 4-39z" fill="url(#g)"/></g>`),
  },
  {
    key: 'laugh',
    label: 'Kulgi',
    url: svg(`<style>@keyframes k{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}} .p{animation:k .6s ease-in-out infinite}</style>
<g class="p"><circle cx="60" cy="60" r="42" fill="#facc15"/><circle cx="46" cy="52" r="5" fill="#3b2a00"/><circle cx="74" cy="52" r="5" fill="#3b2a00"/><path d="M40 70c6 12 34 12 40 0" fill="none" stroke="#3b2a00" stroke-width="6" stroke-linecap="round"/></g>`),
  },
  {
    key: 'star',
    label: 'Yulduz',
    url: svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd75e"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
<style>@keyframes s{to{transform:rotate(360deg)}} .p{transform-origin:60px 60px;animation:s 3s linear infinite}</style>
<g class="p"><polygon points="60,12 74,46 110,46 81,68 92,102 60,82 28,102 39,68 10,46 46,46" fill="url(#g)"/></g>`),
  },
  {
    key: 'rocket',
    label: 'Raketa',
    url: svg(`<style>@keyframes r{0%{transform:translate(0,8px) rotate(-4deg)}50%{transform:translate(4px,-6px) rotate(2deg)}100%{transform:translate(0,8px) rotate(-4deg)}} @keyframes t{0%,100%{opacity:.4;transform:scaleY(.7)}50%{opacity:1;transform:scaleY(1.2)}} .p{animation:r 1.2s ease-in-out infinite} .fl{transform-origin:60px 88px;animation:t .3s ease-in-out infinite}</style>
<g class="p"><path d="M60 14c16 14 22 32 22 52l-22 22-22-22c0-20 6-38 22-52z" fill="#e5e7eb"/><circle cx="60" cy="44" r="9" fill="#38bdf8"/><path class="fl" d="M52 88c4 14 8 18 8 18s4-4 8-18z" fill="#fb923c"/></g>`),
  },
  {
    key: 'party',
    label: 'Bayram',
    url: svg(`<style>@keyframes p{0%{transform:scale(.2);opacity:0}40%{opacity:1}100%{transform:scale(1.1) translateY(-10px);opacity:0}} .c{transform-origin:center;animation:p 1.4s ease-out infinite}</style>
<rect class="c" x="52" y="52" width="16" height="16" rx="4" fill="#ff4d6d" style="animation-delay:0s"/>
<rect class="c" x="30" y="40" width="12" height="12" rx="3" fill="#ffd75e" style="animation-delay:.2s"/>
<rect class="c" x="76" y="42" width="12" height="12" rx="3" fill="#38bdf8" style="animation-delay:.4s"/>
<rect class="c" x="40" y="74" width="12" height="12" rx="3" fill="#a855f7" style="animation-delay:.6s"/>
<rect class="c" x="70" y="72" width="12" height="12" rx="3" fill="#34d399" style="animation-delay:.8s"/>`),
  },
];
