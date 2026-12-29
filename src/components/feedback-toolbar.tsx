"use client";

import { Agentation } from "agentation";
import { useSyncExternalStore } from "react";

// Remembered per browser, so hiding it on the index page hides it everywhere.
const key = "aneka-feedback-toolbar";
const changed = "aneka-feedback-toolbar-changed";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changed, notify);
  };
}

function useVisible() {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) !== "hidden",
    () => false,
  );
}

/** Click an element, write a note, copy it into that section's Claude session. */
export function FeedbackToolbar() {
  // Shortcuts are off so they don't fire while testing the editor.
  return useVisible() ? <Agentation appName="Aneka" enableKeyboardShortcuts={false} /> : null;
}

export function FeedbackToolbarSwitch() {
  const visible = useVisible();
  if (process.env.NODE_ENV !== "development") return null;
  return (
    <button
      type="button"
      className="text-text-secondary hover:text-text-primary"
      onClick={() => {
        localStorage.setItem(key, visible ? "hidden" : "visible");
        window.dispatchEvent(new Event(changed));
      }}
    >
      {visible ? "Hide feedback toolbar" : "Show feedback toolbar"}
    </button>
  );
}
