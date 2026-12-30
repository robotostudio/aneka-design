import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Tiles slide to their new places when files arrive or leave.
 * It only runs when `key` changes, so filtering and searching stay instant.
 */
export function useFlip(root: RefObject<HTMLElement | null>, key: string) {
  const places = useRef(new Map<string, [number, number]>());
  const last = useRef(key);
  useLayoutEffect(() => {
    const move = last.current !== key && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    last.current = key;
    const now = new Map<string, [number, number]>();
    for (const tile of root.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? []) {
      const id = tile.dataset.flip!;
      now.set(id, [tile.offsetLeft, tile.offsetTop]);
      if (!move) continue;
      const before = places.current.get(id);
      const easing = "cubic-bezier(0.2, 0, 0, 1)";
      if (!before) tile.animate([{ opacity: 0, filter: "blur(4px)" }, {}], { duration: 200, easing: "ease-out" });
      else if (before[0] !== tile.offsetLeft || before[1] !== tile.offsetTop)
        tile.animate(
          [{ transform: `translate(${before[0] - tile.offsetLeft}px, ${before[1] - tile.offsetTop}px)` }, { transform: "none" }],
          { duration: 320, easing },
        );
    }
    places.current = now;
  });
}
