import { useEffect, useState } from 'react';
import { useUI } from '../context/UIContext';
import { CreatePostModal } from './CreatePostModal';
import { MobileCameraCreate } from './MobileCameraCreate';

const MOBILE_QUERY = '(max-width: 768px)';

/** Kontent yaratish: kompyuterda modal, telefonda to'liq ekranli kamera. */
export function Create() {
  const { createOpen, closeCreate } = useUI();
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => setMobile(mq.matches);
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
