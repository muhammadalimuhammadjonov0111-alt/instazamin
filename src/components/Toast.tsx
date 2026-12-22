import { Check, Info, TriangleAlert } from 'lucide-react';
import '../styles/toast.css';

export type ToastVariant = 'default' | 'success' | 'error';

interface ToastProps {
  message: string | null;
  variant?: ToastVariant;
}

export function Toast({ message, variant = 'default' }: ToastProps) {
  if (!message) return null;
  const Icon = variant === 'success' ? Check : variant === 'error' ? TriangleAlert : Info;
  return (
    <div className={`toast ${variant}`} role="status">
      <span className="toast-icon">
        <Icon />
      </span>
      {message}
    </div>
  );
}
