"use client";

import { useEffect, useState } from "react";
import s from "./write.module.css";

type Tip = { text: string; keys?: string; left: number; top: number; below: boolean };

/**
 * One tooltip for everything with data-tip. The first waits 300ms, and the next
 * is instant while you move between neighbours.
 */
export function Tooltips() {
  const [tip, setTip] = useState<Tip>();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: HTMLElement | null = null;
    let showing = false;
    let warmUntil = 0;

    function show(element: HTMLElement) {
      if (!element.isConnected || element.ariaExpanded === "true") return;
      const { left, width, top, bottom } = element.getBoundingClientRect();
      const below = top < 44;
      showing = true;
      setTip({
        text: element.dataset.tip ?? "",
        keys: element.dataset.keys,
        left: Math.min(Math.max(left + width / 2, 70), innerWidth - 70),
        top: below ? bottom + 6 : top - 6,
        below,
      });
    }
    function hide(warm = false) {
      clearTimeout(timer);
      if (showing && warm) warmUntil = Date.now() + 300;
      showing = false;
      setTip(undefined);
    }
    function over(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const element = (event.target as Element).closest<HTMLElement>("[data-tip]");
      if (element === current) return;
      const next = showing || Date.now() < warmUntil;
      current = element;
      hide(true);
      if (!element) return;
      if (next) show(element);
      else timer = setTimeout(show, 300, element);
    }
    function focus(event: FocusEvent) {
      const element = (event.target as Element).closest<HTMLElement>("[data-tip]");
      if (element?.matches(":focus-visible")) show(element);
    }
    const dismiss = () => hide();

    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", focus);
    for (const type of ["pointerdown", "keydown", "focusout"])
      document.addEventListener(type, dismiss, true);
    document.addEventListener("scroll", dismiss, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", focus);
      for (const type of ["pointerdown", "keydown", "focusout"])
        document.removeEventListener(type, dismiss, true);
      document.removeEventListener("scroll", dismiss, true);
    };
  }, []);

  if (!tip) return null;
  return (
    <div
      // The control's own label already says this to screen readers.
      aria-hidden
      style={{ left: tip.left, top: tip.top }}
      className={`pointer-events-none fixed z-50 flex -translate-x-1/2 items-center gap-2 rounded-8 bg-border-gray/90 px-2 py-1.5 font-medium whitespace-nowrap ${tip.below ? "" : "-translate-y-full"} ${s.fade}`}
    >
      {tip.text}
      {tip.keys && <kbd className="font-sans text-text-secondary">{tip.keys}</kbd>}
    </div>
  );
}
