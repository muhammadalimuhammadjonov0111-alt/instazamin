import { Gift } from 'lucide-react';
import '../styles/royal-gift.css';

export interface RoyalGiftSceneProps {
  gift?: string;
  coins?: number;
  className?: string;
}

/**
 * "3D Royal Luxury" hadya oynasi: Oltin Toj, Qirollik Olmosi, Qishki Mushakbozlik,
 * Oltin Tulpor va Kosmik Kema — har biri oltin/3D animatsiyali.
 */
export function RoyalGiftScene({ gift, coins, className }: RoyalGiftSceneProps) {
  return (
    <div className={`royal-gift-scene${className ? ` ${className}` : ''}`} aria-label="3D Royal Luxury hadya">
      <div className="royal-gift-head">
        <Gift size={18} />
        <b>{gift || 'Hashamatli Hadya'}</b>
      </div>
      <div className="royal-gift-elements">
        <div className="rg-elem rg-toj" title="Oltin Toj">
          <span>Oltin Toj</span>
        </div>
        <div className="rg-elem rg-olmos" title="Qirollik Olmosi">
          <span>Qirollik Olmosi</span>
        </div>
        <div className="rg-elem rg-snow" title="Qishki Mushakbozlik">
          <span>Qishki Mushakbozlik</span>
        </div>
        <div className="rg-elem rg-tulpor" title="Oltin Tulpor">
          <span>Oltin Tulpor</span>
        </div>
        <div className="rg-elem rg-kema" title="Kosmik Kema">
          <span>Kosmik Kema</span>
        </div>
      </div>
      {typeof coins === 'number' && <div className="royal-gift-coins">+ {coins} ZaminCoin</div>}
    </div>
  );
}
