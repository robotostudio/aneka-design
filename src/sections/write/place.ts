/** Where something sits in the column, ignoring any movement it's in the middle of. */
export function topWithin(element: HTMLElement, frame: HTMLElement | null) {
  let top = 0;
  let at: Element | null = element;
  while (at instanceof HTMLElement && at !== frame?.offsetParent) {
    top += at.offsetTop;
    at = at.offsetParent;
  }
  return top;
}
