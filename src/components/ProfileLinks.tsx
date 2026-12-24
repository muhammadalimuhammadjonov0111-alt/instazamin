import { Globe, Phone, Send, type LucideIcon } from 'lucide-react';
import {
  hasLinks,
  normalizeWebsite,
  phoneHref,
  telegramLabel,
  telegramUrl,
  type ProfileLinks,
} from '../lib/profileLinks';
import '../styles/profile-links.css';

interface ProfileLinksProps {
  links: ProfileLinks;
  className?: string;
}

interface LinkItem {
  key: string;
  label: string;
  title: string;
  href: string;
  Icon: LucideIcon;
  tone: 'tg' | 'call' | 'web';
}

/** Profil bio ostidagi shisha tugmalar: Telegram, Qo'ng'iroq, Veb-sayt. */
export function ProfileLinks({ links, className = '' }: ProfileLinksProps) {
  if (!hasLinks(links)) return null;

  const items: LinkItem[] = [];

  if (links.telegram?.trim()) {
    items.push({
      key: 'tg',
      label: 'Telegram',
      title: telegramLabel(links.telegram),
      href: telegramUrl(links.telegram),
      Icon: Send,
      tone: 'tg',
    });
  }

  if (links.phone?.trim()) {
    items.push({
      key: 'call',
      label: "Qo'ng'iroq qilish",
      title: links.phone.trim(),
      href: phoneHref(links.phone),
      Icon: Phone,
      tone: 'call',
    });
  }

  const site = links.website?.trim();
  if (site) {
    items.push({
      key: 'web',
      label: 'Veb-sayt',
      title: normalizeWebsite(site),
      href: normalizeWebsite(site),
      Icon: Globe,
      tone: 'web',
    });
  }

  if (!items.length) return null;

  return (
    <div className={`pl-row ${className}`.trim()}>
      {items.map(({ key, label, title, href, Icon, tone }) => {
        const external = !href.startsWith('tel:');
        return (
          <a
            key={key}
            className={`pl-btn pl-${tone}`}
            href={href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            title={title}
          >
            <span className="pl-icon">
              <Icon />
            </span>
            <span className="pl-label">{label}</span>
          </a>
        );
      })}
    </div>
  );
}
