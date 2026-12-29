"use client";

import { useEffect, useRef } from "react";

// Measured from Profound's own sign-in panel.
const PITCH = 7;
const DOT = 3;
const TICK_MS = 125;
const REROLL = 0.08 / (750 / TICK_MS);
const greys = ["#201f1e", "#262524", "#434241"];

const roll = () => {
  const n = Math.random();
  return n < 0.5 ? 0 : n < 0.9 ? 1 : 2;
};

/** A quiet, even grid. Now and then a dot changes its mind. */
export function FlickerField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let columns = 0;
    let rows = 0;

    const paint = (i: number) => {
      context.fillStyle = greys[roll()];
      context.fillRect((i % columns) * PITCH, Math.floor(i / columns) * PITCH, DOT, DOT);
    };

    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, devicePixelRatio);
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      columns = Math.ceil(canvas.clientWidth / PITCH);
      rows = Math.ceil(canvas.clientHeight / PITCH);
      for (let i = 0; i < columns * rows; i++) paint(i);
    });
    resize.observe(canvas);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = still
      ? undefined
      : setInterval(() => {
          if (document.hidden) return;
          const count = Math.round(columns * rows * REROLL);
          for (let n = 0; n < count; n++) paint(Math.floor(Math.random() * columns * rows));
        }, TICK_MS);

    return () => {
      resize.disconnect();
      clearInterval(timer);
    };
  }, []);

  return <canvas ref={ref} className={`absolute inset-0 size-full ${className}`} />;
}
