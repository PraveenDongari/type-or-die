import { useEffect, useRef, type ReactNode } from "react";
import type { GameEngine } from "../games/type-or-die/engine/GameEngine";

interface GameCanvasProps {
  engine: GameEngine;
  /** Tapping the playfield brings the keyboard / input focus back. */
  onActivate: () => void;
  children?: ReactNode;
}

/** Hosts the engine's <canvas> and keeps it sized to its container (HiDPI aware). */
export function GameCanvas({ engine, onActivate, children }: GameCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const fit = () => {
      const r = wrap.getBoundingClientRect();
      engine.resize(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
    };
    fit();
    engine.attach(canvas);
    fit();

    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [engine]);

  return (
    <div
      ref={wrapRef}
      className="relative min-h-[140px] flex-1 overflow-hidden"
      onPointerDown={onActivate}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none select-none"
        aria-label="Game field: type the falling words before they reach the danger zone"
      />
      {children}
    </div>
  );
}
