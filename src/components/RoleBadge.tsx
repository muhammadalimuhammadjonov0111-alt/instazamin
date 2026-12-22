import { Crown, ShieldCheck, Star } from 'lucide-react';
import '../styles/role-badge.css';

const ROLES = {
  vip: { label: 'VIP', Icon: Crown },
  creator: { label: 'Creator', Icon: Star },
  moderator: { label: 'Moderator', Icon: ShieldCheck },
} as const;

/** Foydalanuvchi nishoni: VIP, Creator yoki Moderator. */
export function RoleBadge({ role }: { role?: string }) {
  if (!role || !(role in ROLES)) return null;
  const { label, Icon } = ROLES[role as keyof typeof ROLES];
  return (
    <span className={`role-badge role-${role}`}>
      <Icon />
      {label}
    </span>
  );
}
