/**
 * Sidebar uchun maxsus, nozik detallarga ega SVG ikonkalar.
 * Hammasi 24x24, yumshoq burchakli, currentColor bilan ishlaydi.
 */
interface IconProps {
  className?: string;
}

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.1,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

/** Zamonaviy uycha - ichida aniq ajralib turuvchi eshikcha. */
export function SideHome({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 10.6 12 3.6l8.5 7" />
      <path d="M5.6 9.4V18.9A1.6 1.6 0 0 0 7.2 20.5h9.6a1.6 1.6 0 0 0 1.6-1.6V9.4" />
      <path d="M9.8 20.5v-4.7a2.2 2.2 0 0 1 4.4 0v4.7" />
    </svg>
  );
}

/** Gradient refleksli lupa. */
export function SideSearch({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <defs>
        <linearGradient id="sideSearchGrad" x1="4" y1="4" x2="18" y2="18" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f09433" />
          <stop offset="0.5" stopColor="#dc2743" />
          <stop offset="1" stopColor="#bc1888" />
        </linearGradient>
      </defs>
      <circle cx="10.5" cy="10.5" r="6.6" stroke="url(#sideSearchGrad)" />
      <path d="m20.2 20.2-4.9-4.9" />
      <circle cx="8.4" cy="8.4" r="1.35" fill="currentColor" stroke="none" opacity="0.65" />
    </svg>
  );
}

/** Yumaloq kvadrat ichida yorqin "+". */
export function SideCreate({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.2" />
      <path d="M12 8.2v7.6M8.2 12h7.6" />
    </svg>
  );
}

/** Zamonaviy yumaloq burchakli video-play. */
export function SideReels({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3" y="3.4" width="18" height="17.2" rx="5.2" />
      <path d="m10.1 8.7 5.1 3.3-5.1 3.3z" />
    </svg>
  );
}

/** Dinamik uchib turgan samolyotcha. */
export function SideMessages({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M21 3 3.4 10.4l6.9 2.8L17 6.2l-5.3 8.3 2.7 6.9z" />
      <path d="M10.3 13.2 21 3" opacity="0.55" />
    </svg>
  );
}

/** Yurakcha - bosilganda pulsatsiya uchun klass bilan. */
export function SideHeart({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 20.1s-7.6-4.7-7.6-10A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 7.6 3.4c0 5.3-7.6 10-7.6 10z" />
    </svg>
  );
}

/** Logotip yonidagi yaltiroq yulduzcha. */
export function SideSparkle({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M10 2.5 11.7 7.3 16.5 9 11.7 10.7 10 15.5 8.3 10.7 3.5 9 8.3 7.3z" />
      <path d="M18 13.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" opacity="0.8" />
    </svg>
  );
}
