import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import '../styles/draw-canvas.css';

const COLORS = ['#ff2d6f', '#38bdf8', '#34d399', '#f5b301', '#ffffff'];
const SIZES = [3, 6, 10, 16];

interface DrawCanvasProps {
  onChange: (dataUrl: string | null) => void;
}

/** Neon ranglar bilan chizish uchun HTML5 canvas. */
export function DrawCanvas({ onChange }: DrawCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);

  const paintBg = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0713';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    void rect;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    paintBg(canvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const { x, y } = point(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = point(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.shadowColor = color;
    ctx.shadowBlur = size * 1.8;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) onChange(canvas.toDataURL('image/png'));
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    paintBg(canvas);
    onChange(null);
  };

  return (
    <div className="draw-canvas">
      <canvas
        ref={canvasRef}
        className="draw-surface"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        onPointerCancel={end}
      />

      <div className="draw-tools">
        <div className="draw-colors">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`draw-color${color === c ? ' active' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
              aria-label={`Rang ${c}`}
            />
          ))}
        </div>
        <div className="draw-sizes">
          {SIZES.map((n) => (
            <button
              key={n}
              type="button"
              className={`draw-size${size === n ? ' active' : ''}`}
              onClick={() => setSize(n)}
              aria-label={`Qalinlik ${n}`}
            >
              <i style={{ width: n, height: n }} />
            </button>
          ))}
        </div>
        <button type="button" className="draw-clear" onClick={clear}>
          <RotateCcw /> Tozalash
        </button>
      </div>
      <p className="draw-hint muted small">Neon rang va qalam qalinligini tanlab, qora tuval ustida chizing.</p>
    </div>
  );
}
