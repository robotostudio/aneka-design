import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/** The title and tabs. */
const height = 84;
/** How far the page scrolls before the filters reach the tabs. */
const start = 16;

/** Scrolled back up while searching from the strip, so the same search carries on in the title bar. */
function handOver(main: HTMLElement, bar: HTMLElement) {
  const from = document.activeElement;
  const to = bar.querySelector("input");
  if (!(from instanceof HTMLInputElement) || !to || !from.closest("[data-strip-search]") || !main.contains(from)) return;
  const { selectionStart, selectionEnd } = from;
  to.focus({ preventScroll: true });
  to.setSelectionRange(selectionStart, selectionEnd);
}

/**
 * Profound's scrolling header. It slides away as you scroll down and back as you scroll up, moving with the scroll
 * and not on a timer. `--bar` is where the filters stick: under the header, or at the top once it's gone.
 *
 * `data-hiding` is set while any of it is hidden, and `data-away` once all of it is.
 *
 * When `showing` changes, the list goes back to its first row, without moving the filters you're using.
 */
export function useRetract(header: RefObject<HTMLElement | null>, enabled: boolean, showing: string) {
  const at = useRef({ hidden: 0, top: 0 });

  useEffect(() => {
    const bar = header.current;
    const main = bar?.closest("main");
    if (!bar || !main || !enabled) return;

    const apply = () => {
      const { hidden, top } = at.current;
      main.style.setProperty("--bar", `${height - hidden}px`);
      bar.style.transform = hidden ? `translateY(${-hidden}px)` : "";
      main.toggleAttribute("data-stuck", top - hidden > start);
      main.toggleAttribute("data-hiding", hidden > 0);
      main.toggleAttribute("data-away", hidden === height);
    };
    const onScroll = () => {
      const now = at.current;
      const top = Math.max(0, main.scrollTop);
      now.hidden = Math.min(height, top, Math.max(0, now.hidden + top - now.top));
      now.top = top;
      apply();
      if (!now.hidden) handOver(main, bar);
    };
    // So "/" and Tab never land on something that's slid out of view.
    const onFocus = () => {
      at.current.hidden = 0;
      apply();
    };
    onScroll();
    main.addEventListener("scroll", onScroll, { passive: true });
    bar.addEventListener("focusin", onFocus);
    return () => {
      main.removeEventListener("scroll", onScroll);
      bar.removeEventListener("focusin", onFocus);
    };
  }, [header, enabled]);

  const last = useRef(showing);
  useLayoutEffect(() => {
    if (last.current === showing) return;
    last.current = showing;
    const main = header.current?.closest("main");
    const top = start + at.current.hidden;
    if (!main || !enabled) return;
    if (main.scrollTop > top) main.scrollTop = top;
    // A shorter list may already have moved the page. Noting where it is now keeps that from counting as scrolling up.
    at.current.top = main.scrollTop;
  }, [header, enabled, showing]);

  /** Moves the page to make up for a row added above, so what you're reading stays put and the header doesn't react. */
  return (by: number) => {
    const main = header.current?.closest("main");
    if (!main) return;
    main.scrollTop += by;
    at.current.top = main.scrollTop;
  };
}
