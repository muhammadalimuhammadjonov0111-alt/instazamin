import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useBloomOrigin } from '../lib/useBloomOrigin';
import '../styles/modal.css';

interface ModalProps {
  children: ReactNode;
  onClose: () => void;
  className?: string;
}

/** Modal ichidagi X tugmalari uchun: silliq yopilishni so'raydi. */
export function requestModalClose() {
  window.dispatchEvent(new CustomEvent('iz:modal-close'));
}

/**
 * Umumiy modal oyna.
 * Bosilgan joydan (transform-origin) prujinali "bloom" bilan ochiladi
 * va yopilganda ham shu tarzda silliq kichrayadi.
 */
export function Modal({ children, onClose, className = '' }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const origin = useBloomOrigin(ref);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  const closeAnimated = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(onClose, 320);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAnimated();
    };
    const onRequest = () => closeAnimated();
    window.addEventListener('keydown', onKey);
    window.addEventListener('iz:modal-close', onRequest);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('iz:modal-close', onRequest);
    };
  }, [closeAnimated]);

  return createPortal(
    <div
      className={`modal-overlay${closing ? ' closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAnimated();
      }}
    >
      <div ref={ref} className={`modal ${className}${closing ? ' closing' : ''}`} style={origin}>
        {children}
      </div>
    </div>,
    document.body
  );
}
