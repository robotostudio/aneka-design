/** Stops the rest of a press, so whatever is under the pointer never hears about it. */
function swallowPress() {
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const done = () => {
    // The click arrives straight after the pointer lifts, so wait until it has passed.
    setTimeout(() => {
      for (const type of ["mousedown", "mouseup", "click"]) removeEventListener(type, stop, true);
    });
    removeEventListener("pointerup", done, true);
    removeEventListener("pointercancel", done, true);
  };
  for (const type of ["mousedown", "mouseup", "click"]) addEventListener(type, stop, true);
  addEventListener("pointerup", done, true);
  addEventListener("pointercancel", done, true);
}

/**
 * Closes a menu when someone presses anywhere outside it, and does nothing else:
 * the press doesn't also open or click what's underneath. Returns the clean-up,
 * for an effect. Pass the menu's own button too, so it can still close the menu.
 */
export function onPressAway(inside: (HTMLElement | null)[], close: () => void) {
  const press = (event: PointerEvent) => {
    if (inside.some((element) => element?.contains(event.target as Node))) return;
    if (event.button === 0) {
      // The press itself too, or something that acts on it, like the AI Marketer bar, still would.
      event.stopPropagation();
      swallowPress();
    }
    close();
  };
  document.addEventListener("pointerdown", press, true);
  return () => document.removeEventListener("pointerdown", press, true);
}
