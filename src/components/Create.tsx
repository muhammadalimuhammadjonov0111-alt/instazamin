import { useEffect, useState } from 'react';
import { useUI } from '../context/UIContext';
import { CreatePostModal } from './CreatePostModal';
import { MobileCameraCreate } from './MobileCameraCreate';

const MOBILE_QUERY = '(max-width: 768px)';

/** Kontent yaratish: kompyuterda modal, telefonda (<= 768px) to'liq ekranli kamera. */
export function Create() {
  const { createOpen, closeCreate } = useUI();
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768
  );

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => setMobile(window.innerWidth <= 768 || mq.matches);
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  if (!createOpen) return null;
  return mobile ? <MobileCameraCreate onClose={closeCreate} /> : <CreatePostModal />;
}

export default Create;
