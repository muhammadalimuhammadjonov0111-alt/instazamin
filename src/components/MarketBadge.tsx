import { Crown, Flame, Gem, Rocket, type LucideIcon } from 'lucide-react';
import { useMarket } from '../lib/useMarket';
import '../styles/market-badge.css';

const ICONS: Record<string, LucideIcon> = { vip: Crown, legend: Flame, diamond: Gem, rocket: Rocket };
const LABELS: Record<string, string> = { vip: 'VIP', legend: 'Legend', diamond: 'Creator', rocket: 'Raketa' };

/** Foydalanuvchi marketdan sotib olib taqqan nishon. */
export function MarketBadge({ className = '' }: { className?: string }) {
  const { badge } = useMarket();
  if (!badge) return null;
  const Icon = ICONS[badge] ?? Crown;
  return (
    <span className={`market-badge mb-${badge} ${className}`} title={LABELS[badge]}>
      <Icon />
      {LABELS[badge]}
    </span>
  );
}
