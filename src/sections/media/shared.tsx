"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { limits } from "./store";
import s from "./media.module.css";

export function Empty({ icon, title, body, children }: { icon: IconName; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex grow flex-col items-center justify-center pb-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-bg-secondary text-text-secondary">
        <Icon name={icon} size={24} />
      </span>
      <h2 className="mt-4 text-[18px] leading-6 font-semibold tracking-[-0.25px]">{title}</h2>
      <p className="mt-1 max-w-80 text-balance text-text-secondary">{body}</p>
      {children && <div className="mt-4 flex flex-col items-center">{children}</div>}
    </div>
  );
}

/** Counts drags in and out, because moving over a child also fires a leave. */
export function useDrop(onFiles: (files: File[]) => void) {
  const [over, setOver] = useState(false);
  const receive = useRef(onFiles);
  useEffect(() => {
    receive.current = onFiles;
  });
  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setOver(true);
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth -= 1;
      if (depth <= 0) setOver(false);
    };
    const move = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setOver(false);
      receive.current([...(event.dataTransfer?.files ?? [])]);
    };
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length) receive.current(files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", move);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", move);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, []);
  return over;
}

/** Covers whatever it sits in while files are held over the page. */
export function DropHint({ className }: { className: string }) {
  return (
    <div className={`pointer-events-none z-40 bg-bg-primary/90 p-3 ${className} ${s.fade}`}>
      <div className="flex h-full flex-col items-center justify-center rounded-8 border border-dashed border-fill-tertiary text-center">
        <Icon name="upload" size={24} className="text-text-secondary" />
        <p className="mt-4 text-[18px] leading-6 font-semibold tracking-[-0.25px]">Drop to upload</p>
        <p className="mt-1 text-text-secondary">{limits}</p>
      </div>
    </div>
  );
}

/** Arrow keys, Home and End, in a grid whose columns depend on its width. */
export function moveInGrid(event: KeyboardEvent, tiles: HTMLElement[]) {
  const at = tiles.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  const top = tiles[0].getBoundingClientRect().top;
  const columns = Math.max(1, tiles.filter((tile) => tile.getBoundingClientRect().top === top).length);
  const to = {
    ArrowRight: at + 1,
    ArrowLeft: at - 1,
    ArrowDown: at + columns,
    ArrowUp: at - columns,
    Home: 0,
    End: tiles.length - 1,
  }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  // Down from a full row still reaches a shorter last row.
  const target = tiles[to] ?? (event.key === "ArrowDown" && at < tiles.length - 1 ? tiles.at(-1) : undefined);
  target?.focus({ preventScroll: true });
  target?.closest("li")?.scrollIntoView({ block: "nearest" });
}
