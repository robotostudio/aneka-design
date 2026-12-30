"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import s from "./write.module.css";

type Tip = { text: string; keys?: string; beside: boolean; at: DOMRect };

/** How far a tip sits from its control, and from the window's edges. */
const gap = 6;
const edge = 8;
const within = (at: number, size: number, room: number) => Math.max(edge, Math.min(at, room - edge - size));

/** Above its control, or below when there's no room. Beside it when asked, for controls that are stacked. */
function placeFor({ at, beside }: Tip, width: number, height: number) {
  if (beside && at.right + gap + width <= innerWidth - edge)
    return { left: at.right + gap, top: within(at.top + (at.height - height) / 2, height, innerHeight) };
  const above = at.top - gap - height;
  return { left: within(at.left + (at.width - width) / 2, width, innerWidth), top: above < edge ? at.bottom + gap : above };
}

/**
 * One tooltip for everything with data-tip. The first waits 300ms, and the next
 * is instant while you move between neighbours. data-keys adds a shortcut, and data-side="right" puts it beside the control.
 */
export function Tooltips() {
  const [tip, setTip] = useState<Tip>();
  const box = useRef<HTMLDivElement>(null);

  // Measured before it's painted, so a long tip never touches the edge.
  useLayoutEffect(() => {
    if (!tip || !box.current) return;
    const { left, top } = placeFor(tip, box.current.offsetWidth, box.current.offsetHeight);
    box.current.style.left = `${left}px`;
    box.current.style.top = `${top}px`;
  }, [tip]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: HTMLElement | null = null;
    let showing = false;
    let warmUntil = 0;

    function show(element: HTMLElement) {
      if (!element.isConnected || element.ariaExpanded === "true") return;
      showing = true;
      setTip({
        text: element.dataset.tip ?? "",
        keys: element.dataset.keys,
        beside: element.dataset.side === "right",
        at: element.getBoundingClientRect(),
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
      ref={box}
      className={`pointer-events-none fixed top-0 left-0 z-50 flex items-center gap-2 rounded-8 bg-border-gray/90 px-2 py-1.5 font-medium whitespace-nowrap ${s.fade}`}
    >
      {tip.text}
      {tip.keys && <kbd className="font-sans text-text-secondary">{tip.keys}</kbd>}
    </div>
  );
}
