/** Atmosfera mavzulari - bitta joyda (MoreMenu, Settings). */
export interface ThemeOption {
  key: string;
  label: string;
  swatch: string;
}

export const THEMES: ThemeOption[] = [
  { key: 'cosmic', label: 'Kosmik Neon', swatch: 'linear-gradient(135deg, #09090f, #e1306c 55%, #7c3aed)' },
  { key: 'gold', label: 'Oltin Samarqand', swatch: 'linear-gradient(135deg, #120d06, #f5b301 55%, #f97316)' },
  { key: 'cyber', label: 'Kiberpank', swatch: 'linear-gradient(135deg, #050a12, #22d3ee 55%, #a3e635)' },
  { key: 'light', label: "Yorug'", swatch: 'linear-gradient(135deg, #fafafa, #e1306c 55%, #833ab4)' },
];

export function normalizeTheme(value: string | null): string {
  if (value === 'light' || value === 'gold' || value === 'cyber') return value;
  if (value === 'dark') return 'cosmic';
  return 'cosmic';
}
