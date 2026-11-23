import { useEffect, useRef } from 'react';
import type { MouseEvent, MutableRefObject, ReactNode } from 'react';
import { H, W } from '../sim';
import type { Sim } from '../sim';
import { drawMap, readPalette } from '../render/drawMap';
import type { Palette } from '../render/drawMap';

interface Props {
  simRef: MutableRefObject<Sim | null>;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  children?: ReactNode;
}

/** The field map. Draws every animation frame from the live sim, independent of React renders. */
export function MapCanvas({ simRef, selectedId, onSelect, children }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cellRef = useRef(20);
  const selRef = useRef(selectedId);
  selRef.current = selectedId;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let palette: Palette = readPalette(canvas);

    const resize = () => {
      const w = canvas.parentElement!.clientWidth || 800;
      const dpr = window.devicePixelRatio || 1;
      cellRef.current = w / W;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(cellRef.current * H * dpr);
      canvas.style.height = `${cellRef.current * H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      palette = readPalette(canvas);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement!);

    let raf = 0;
    const frame = () => {
      drawMap(ctx, simRef.current!, cellRef.current, selRef.current, palette);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [simRef]);

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const c = cellRef.current;
    const x = (e.clientX - r.left) / c - 0.5;
    const y = (e.clientY - r.top) / c - 0.5;
    let best: number | null = null;
    let bd = 1.6;
    for (const a of simRef.current!.agents) {
      const d = Math.hypot(a.rx - x, a.ry - y);
      if (d < bd) {
        bd = d;
        best = a.id;
      }
    }
    onSelect(best);
  };

  return (
    <div className="canvas-wrap">
      <canvas ref={canvasRef} onClick={handleClick} aria-label="Simulation map. Click an agent to inspect it." />
      {children}
    </div>
  );
}
