import type { ReactNode } from 'react';
import '../styles/frames.css';

interface FrameRingProps {
  frame: string;
  children: ReactNode;
}

/** Avatar atrofidagi animatsion ramka (neon, oltin, olov, zumrad). */
export function FrameRing({ frame, children }: FrameRingProps) {
  if (!frame) return <>{children}</>;
  return <span className={`frame-ring frame-${frame}`}>{children}</span>;
}
