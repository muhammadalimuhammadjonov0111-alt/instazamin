import { ExternalLink, Megaphone } from 'lucide-react';
import type { SponsoredAd } from '../lib/monetization';
import '../styles/sponsored-post.css';

/** Bosh sahifa lentasidagi Hamkorlik posti (Supabase sponsored_ads). */
export function SponsoredPostCard({ ad }: { ad: SponsoredAd }) {
  const buttonLabel = ad.button_text?.trim() || 'Batafsil';
  const href = /^https?:\/\//i.test(ad.action_url) ? ad.action_url : 'https://t.me/instazaminn';

  return (
    <article className="sponsored-post">
      <header className="sponsored-head">
        <span className="sponsored-label">
          <Megaphone size={14} /> Hamkorlik posti
        </span>
        <span className="sponsored-by">{ad.sponsor_name}</span>
      </header>

      <div className="sponsored-body">
        <div className="sponsored-text">
          <h3>{ad.title}</h3>
          {ad.description && <p>{ad.description}</p>}
          <a className="sponsored-cta" href={href} target="_blank" rel="noreferrer">
            {buttonLabel} <ExternalLink size={14} />
          </a>
        </div>
        {ad.image_url && (
          <div className="sponsored-media">
            <img src={ad.image_url} alt={ad.title} />
          </div>
        )}
      </div>
    </article>
  );
}
