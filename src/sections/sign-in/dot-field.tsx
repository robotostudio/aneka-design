"use client";

import { useEffect, useRef } from "react";

const GAP = 8;
const FRAME_MS = 50;
const LEVELS = 10;

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Smooth noise from 0 to 1. */
function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
  const bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
  return top * (1 - v) + bottom * v;
}

/** A grid of dots with a slow band of light drifting round the card, and a few sparks. */
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = -Infinity;

    function draw(time: number) {
      if (!context) return;
      const t = time / 1000;
      const paths = Array.from({ length: LEVELS }, () => new Path2D());
      for (let y = GAP / 2; y < height; y += GAP) {
        for (let x = GAP / 2; x < width; x += GAP) {
          const dx = (x - width / 2) / 280;
          const dy = (y - height / 2) / 330;
          const drift = noise(x / 190 + t * 0.05, y / 190 - t * 0.035);
          const ring = Math.hypot(dx, dy) - 0.8 - drift * 0.55;
          const angle = Math.atan2(dy, dx);
          const sweep = 0.55 + 0.45 * Math.cos(angle * 2 - t * 0.12 + 0.9);
          const band = Math.exp(-(ring * ring) / 0.035) * sweep;
          const seed = hash(x, y);
          const twinkle = seed > 0.965 ? Math.max(0, Math.sin(t * (0.5 + seed) + seed * 900)) : 0;
          const light = Math.min(1, 0.06 + band * (0.55 + 0.25 * seed) + twinkle * (0.12 + band * 0.5));
          const size = 1 + light * 1.4;
          paths[Math.floor(light * (LEVELS - 0.01))].rect(x - size / 2, y - size / 2, size, size);
        }
      }
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#d6d5d4";
      paths.forEach((path, level) => {
        context.globalAlpha = 0.05 + (level / LEVELS) * 0.6;
        context.fill(path);
      });
    }

    function loop(time: number) {
      if (time - last >= FRAME_MS && width > 0) {
        last = time;
        draw(time);
      }
      if (!still.matches) frame = requestAnimationFrame(loop);
    }

    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, devicePixelRatio);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      if (width > 0) draw(performance.now());
    });
    resize.observe(canvas);
    frame = requestAnimationFrame(loop);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#2b2a29_0%,transparent_65%)]" />
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </>
  );
}
