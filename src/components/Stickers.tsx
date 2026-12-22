import {
  Cat,
  Coffee,
  Crown,
  Flame,
  Ghost,
  Heart,
  Laugh,
  PartyPopper,
  Rocket,
  Sparkles,
  Star,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import '../styles/stickers.css';

export interface StickerDef {
  key: string;
  label: string;
  Icon: LucideIcon;
  gradient: string;
  anim: string;
}

/** Serverdagi STICKER_KEYS bilan bir xil bo'lishi kerak. */
export const STICKERS: StickerDef[] = [
  { key: 'heart', label: 'Sevgi', Icon: Heart, gradient: 'linear-gradient(135deg,#ff4d6d,#dc2743)', anim: 'st-bounce' },
  { key: 'fire', label: 'Olov', Icon: Flame, gradient: 'linear-gradient(135deg,#fb923c,#ef4444)', anim: 'st-flicker' },
  { key: 'laugh', label: 'Kulgi', Icon: Laugh, gradient: 'linear-gradient(135deg,#facc15,#f59e0b)', anim: 'st-wobble' },
  { key: 'star', label: 'Yulduz', Icon: Star, gradient: 'linear-gradient(135deg,#38bdf8,#6366f1)', anim: 'st-spin-slow' },
  { key: 'rocket', label: 'Raketa', Icon: Rocket, gradient: 'linear-gradient(135deg,#a855f7,#6366f1)', anim: 'st-launch' },
  { key: 'crown', label: 'Toj', Icon: Crown, gradient: 'linear-gradient(135deg,#ffd75e,#f5b301)', anim: 'st-bounce' },
  { key: 'party', label: 'Bayram', Icon: PartyPopper, gradient: 'linear-gradient(135deg,#ec4899,#8b5cf6)', anim: 'st-wobble' },
  { key: 'coffee', label: 'Kofe', Icon: Coffee, gradient: 'linear-gradient(135deg,#a16207,#78350f)', anim: 'st-pulse' },
  { key: 'sparkles', label: 'Yaltiroq', Icon: Sparkles, gradient: 'linear-gradient(135deg,#22d3ee,#a855f7)', anim: 'st-spin-slow' },
  { key: 'ghost', label: 'Arvoh', Icon: Ghost, gradient: 'linear-gradient(135deg,#64748b,#334155)', anim: 'st-float' },
  { key: 'cat', label: 'Mushuk', Icon: Cat, gradient: 'linear-gradient(135deg,#f97316,#db2777)', anim: 'st-wobble' },
  { key: 'zap', label: 'Chaqmoq', Icon: Zap, gradient: 'linear-gradient(135deg,#facc15,#84cc16)', anim: 'st-flicker' },
];

/** Bitta stikerni animatsiya bilan ko'rsatadi. */
export function StickerView({ sticker, size = 'md' }: { sticker: string; size?: 'sm' | 'md' | 'lg' }) {
  const def = STICKERS.find((s) => s.key === sticker);
  if (!def) return null;
  const { Icon, gradient, anim, label } = def;
  return (
    <span className={`sticker sticker-${size} ${anim}`} style={{ background: gradient }} title={label}>
      <Icon />
    </span>
  );
}

/** Stiker tanlash paneli. */
export function StickerPicker({ onPick }: { onPick: (key: string) => void }) {
  return (
    <div className="sticker-picker">
      {STICKERS.map((s) => {
        const { Icon, gradient, anim, key, label } = s;
        return (
          <button key={key} type="button" title={label} onClick={() => onPick(key)}>
            <span className={`sticker sticker-sm ${anim}`} style={{ background: gradient }}>
              <Icon />
            </span>
          </button>
        );
      })}
    </div>
  );
}
