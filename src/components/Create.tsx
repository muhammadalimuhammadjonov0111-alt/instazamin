import { useEffect, useState } from 'react';
import { useUI } from '../context/UIContext';
import { CreatePostModal } from './CreatePostModal';
import { MobileCameraCreate } from './MobileCameraCreate';

/** Telefon/planshet aniqlash: UA + kenglik + touch. */
function isMobileDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900 || navigator.maxTouchPoints > 0;
}

/** Kontent yaratish: kompyuterda modal, telefonda to'liq ekranli kamera. */
export function Create() {
  const { createOpen, closeCreate } = useUI();
  const [mobile, setMobile] = useState(() => isMobileDevice());

  useEffect(() => {
    const sync = () => setMobile(isMobileDevice());
    sync();
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('resize', sync);
    };
  }, []);

  if (!createOpen) return null;
  return mobile ? <MobileCameraCreate onClose={closeCreate} /> : <CreatePostModal />;
}

export default Create;
