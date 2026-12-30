"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { onPressAway } from "@/lib/press-away";

export type MenuItem = { label: string; icon?: IconName; checked?: boolean; danger?: boolean; /** The key that does the same from the grid. */ keys?: string; run: () => void };

/**
 * Palermo's dropdown: 12px corners, 4px padding, 34px rows, no enter animation.
 * It's a browser popover, so it isn't cut off by a tile or a dialog.
 */
export function Menu({
  label,
  items,
  className,
  tabIndex,
  children,
}: {
  label: string;
  items: MenuItem[];
  className: string;
  tabIndex?: number;
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // A click outside only closes it. It doesn't also open the picture underneath.
  useEffect(() => {
    if (!open) return;
    return onPressAway([menu.current, button.current], () => {
      menu.current?.hidePopover();
      button.current?.focus({ preventScroll: true });
    });
  }, [open]);

  function place() {
    const at = button.current!.getBoundingClientRect();
    const height = items.length * 34 + 8;
    const below = at.bottom + 4 + height < innerHeight;
    menu.current!.style.top = `${below ? at.bottom + 4 : at.top - height - 4}px`;
    menu.current!.style.left = `${Math.max(8, at.right - 176)}px`;
  }

  function onKeyDown(event: KeyboardEvent) {
    // The grid behind listens for the same keys.
    event.stopPropagation();
    if (event.key === "Tab") return menu.current?.hidePopover();
    const rows = [...(menu.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    rows[(to + rows.length) % rows.length]?.focus();
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        tabIndex={tabIndex}
        aria-label={label}
        aria-haspopup="menu"
        popoverTarget={id}
        onKeyDown={(event) => event.stopPropagation()}
        className={className}
      >
        {children}
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        onBeforeToggle={(event) => event.newState === "open" && place()}
        onToggle={(event) => {
          setOpen(event.newState === "open");
          if (event.newState === "open") menu.current?.querySelector("button")?.focus();
        }}
        onKeyDown={onKeyDown}
        className="fixed inset-auto m-0 w-44 rounded-12 bg-bg-primary p-1 text-text-primary shadow-menu"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role={item.checked === undefined ? "menuitem" : "menuitemradio"}
            aria-checked={item.checked}
            onClick={() => {
              menu.current?.hidePopover();
              item.run();
            }}
            className={`flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary ${item.danger ? "text-red-base" : ""}`}
          >
            {item.icon && <Icon name={item.icon} />}
            <span className="grow">{item.label}</span>
            {item.checked && <Icon name="check" className="text-text-tertiary" />}
            {item.keys && <kbd className="font-sans font-normal text-text-tertiary">{item.keys}</kbd>}
          </button>
        ))}
      </div>
    </>
  );
}
