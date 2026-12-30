"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { onPressAway } from "@/lib/press-away";

/**
 * A press outside only closes the pop-up, as everywhere else in the app. In the text it also gives the post
 * its focus back, with the cursor and selection where they were, so you can carry on typing.
 */
export function closeOnPressAway(inside: HTMLElement | null, close: () => void) {
  let inText: HTMLElement | null = null;
  const note = (event: PointerEvent) => {
    inText = (event.target as Element).closest<HTMLElement>(".tiptap");
  };
  document.addEventListener("pointerdown", note, true);
  const stop = onPressAway([inside], () => {
    close();
    if (inText && document.activeElement !== inText) inText.focus({ preventScroll: true });
  });
  return () => {
    document.removeEventListener("pointerdown", note, true);
    stop();
  };
}

/**
 * Open state that closes on a click outside or Escape. With `through`, that click also does what it normally would,
 * for a pop-up that has nothing left to ask.
 */
export function usePopover(through = false) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    if (through) document.addEventListener("pointerdown", outside);
    const stop = through ? () => document.removeEventListener("pointerdown", outside) : closeOnPressAway(root.current, () => setOpen(false));
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
    };
    document.addEventListener("keydown", escape);
    return () => {
      stop();
      document.removeEventListener("keydown", escape);
    };
  }, [open, through]);
  return { open, setOpen, root };
}

export type MenuItem = { label: string; icon: IconName; active: boolean; run: () => void };

/** Palermo's dropdown: 12px corners, 4px padding, 34px rows. */
export function Menu({
  label,
  icon,
  items,
}: {
  label: string;
  icon: IconName;
  items: MenuItem[];
}) {
  const { open, setOpen, root } = usePopover();

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Tab") return setOpen(false);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const rows = [...(root.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
    const step = event.key === "ArrowDown" ? 1 : -1;
    const at = rows.indexOf(document.activeElement as HTMLElement);
    rows[(at + step + rows.length) % rows.length]?.focus();
  }

  return (
    <div ref={root} className="relative" onKeyDown={open ? onKeyDown : undefined}>
      <button
        type="button"
        aria-label={`Text style: ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        data-tip="Text style"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen(!open)}
        className="flex h-7 items-center gap-1.5 rounded-8 px-1.5 hover:bg-bg-tertiary aria-expanded:bg-bg-tertiary"
      >
        <Icon name={icon} />
        <Icon name="chevron-down" className="text-text-tertiary" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Text style"
          className="absolute top-8 left-0 z-20 w-40 rounded-12 bg-bg-primary p-1 shadow-menu"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitemradio"
              aria-checked={item.active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                item.run();
                setOpen(false);
              }}
              className="flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary"
            >
              <Icon name={item.icon} />
              <span className="grow">{item.label}</span>
              {item.active && <Icon name="check" className="text-text-tertiary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Tool({
  label,
  keys,
  icon,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  keys?: string;
  icon?: IconName;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      data-tip={label}
      data-keys={keys}
      disabled={disabled}
      // Keeps the cursor and selection in the post.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="flex h-7 min-w-7 shrink-0 items-center justify-center gap-1.5 rounded-8 px-1.5 font-medium hover:bg-bg-tertiary aria-pressed:bg-control-selected disabled:pointer-events-none disabled:text-text-quaternary"
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export const Divider = () => <span aria-hidden className="mx-1.5 h-3 w-px shrink-0 bg-border-gray" />;
