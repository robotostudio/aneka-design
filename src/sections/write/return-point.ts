import type { Editor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import { useEffect, type RefObject } from "react";
import { getDraft } from "./store";

/** Where you were in a post. The scroll is kept as a paragraph, because pictures above it can take a moment to load. */
type Place = { page: string; draft: string; from: number; to: number; writing: boolean; block: number; offset: number };

const key = "aneka-write-place";
/** Only when this post is the page that was refreshed. Opening it from the list starts at the top. */
let place: Place | null | undefined;
function lastPlace() {
  if (place !== undefined) return place;
  const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  try {
    const kept: Place | null = JSON.parse(sessionStorage.getItem(key) ?? "null");
    place = load?.type === "reload" && load.name === kept?.page ? kept : null;
  } catch {
    place = null;
  }
  return place ?? null;
}

/** A refresh brings you back to the line you were on, with the cursor where it was. */
export function useReturnPoint(editor: Editor, scroller: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = scroller.current;
    if (!page) return;
    const { dom } = editor.view;
    const offsetOf = (block: Element) => block.getBoundingClientRect().top - page.getBoundingClientRect().top;

    const leave = () => {
      const { from, to } = editor.state.selection;
      const block = page.scrollTop ? [...dom.children].findIndex((child) => offsetOf(child) + child.clientHeight > 0) : -1;
      const now: Place = { page: location.href, draft: getDraft(), from, to, writing: dom.contains(document.activeElement), block, offset: block < 0 ? 0 : offsetOf(dom.children[block]) };
      try {
        sessionStorage.setItem(key, JSON.stringify(now));
      } catch {
        // Storage is blocked, so it opens at the top.
      }
    };
    addEventListener("pagehide", leave);

    const last = lastPlace();
    let settle: ResizeObserver | undefined;
    const done = () => {
      settle?.disconnect();
      place = null;
    };
    const timer = setTimeout(done, 2000);
    const touched = ["wheel", "pointerdown", "keydown"] as const;
    if (last?.draft === getDraft()) {
      const { doc, tr } = editor.state;
      const inside = (pos: number) => doc.resolve(Math.min(pos, doc.content.size));
      editor.view.dispatch(tr.setSelection(TextSelection.between(inside(last.from), inside(last.to))));
      if (last.writing) dom.focus({ preventScroll: true });
      const hold = () => {
        const block = dom.children[last.block];
        if (block) page.scrollTop += offsetOf(block) - last.offset;
      };
      hold();
      settle = new ResizeObserver(hold);
      settle.observe(dom);
      // Yours from the first touch.
      for (const type of touched) page.addEventListener(type, done, { once: true, passive: true });
    }
    return () => {
      removeEventListener("pagehide", leave);
      clearTimeout(timer);
      settle?.disconnect();
      for (const type of touched) page.removeEventListener(type, done);
    };
  }, [editor, scroller]);
}
