import { useEffect, useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { RoyalGiftScene } from './RoyalGiftScene';

const EVENT = 'iz:royal-gift-celebrate';

/** Gift yuborilganda ekrada 3 soniya davomida 3D Royal Luxury hadya oynasi ishlaydi. */
export function GiftCelebrationOverlay() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = () => {
      setShow(true);
      window.setTimeout(() => setShow(false), 3000);
    };
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, []);

  if (!show) return null;
  return (
    <div className="gift-celebrate-overlay" aria-hidden="true">
      <PartyPopper size={28} />
      <RoyalGiftScene gift="3D Hashamatli Hadya" coins={30} />
    </div>
  );
}
