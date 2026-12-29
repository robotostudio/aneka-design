import { useEffect, useSyncExternalStore } from "react";

/** Remembered in this browser, so every page opens with the sidebar as you left it. */
const key = "aneka-sidebar";
let state = { collapsed: false, moving: false };
const initial = state;
let started = false;
let settle: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: typeof state) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    try {
      // No `moving`, so a reload doesn't replay the animation.
      if (localStorage.getItem(key) === "collapsed") set({ collapsed: true, moving: false });
    } catch {
      // Opens expanded.
    }
  }
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSidebar() {
  const collapsed = !state.collapsed;
  set({ collapsed, moving: true });
  clearTimeout(settle);
  // Otherwise the next page would play the animation again as it opens.
  settle = setTimeout(() => set({ collapsed, moving: false }), 350);
  try {
    localStorage.setItem(key, collapsed ? "collapsed" : "expanded");
  } catch {
    // Lasts until the tab closes.
  }
}

export const useSidebar = () => useSyncExternalStore(subscribe, () => state, () => initial);

/** ⌘B, or Ctrl B. While you're writing, it stays bold. */
export function useSidebarShortcut() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "b" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input, textarea, dialog"));
      if (event.defaultPrevented || typing) return;
      event.preventDefault();
      toggleSidebar();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
