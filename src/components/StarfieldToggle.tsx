import { Sparkles } from 'lucide-react';
import { useStarfield } from '../lib/useStarfield';
import '../styles/starfield.css';

/** "Yulduzlar" rejimini yoqish/o'chirish tugmasi. */
export function StarfieldToggle({ className = '' }: { className?: string }) {
  const [on, toggle] = useStarfield();
  return (
    <button
      type="button"
      className={`starfield-toggle${on ? ' on' : ''} ${className}`}
      onClick={toggle}
      title="Yulduzli tun"
      aria-label="Yulduzli tun"
      aria-pressed={on}
    >
      <Sparkles />
    </button>
  );
}
