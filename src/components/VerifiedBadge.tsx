import { BadgeCheck } from 'lucide-react';

interface VerifiedBadgeProps {
  size?: number;
}

/** Ko'k "Verified" belgisi. */
export function VerifiedBadge({ size = 14 }: VerifiedBadgeProps) {
  return <BadgeCheck className="verified-badge" size={size} aria-label="Tasdiqlangan akkaunt" />;
}
