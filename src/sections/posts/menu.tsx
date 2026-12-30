"use client";

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Icon, type IconName } from "@/components/icon";
import { onPressAway } from "@/lib/press-away";

export type MenuItem = {
  label: string;
  icon?: IconName;
  /** Set on choices. */
  checked?: boolean;
  danger?: boolean;
  /** Opens a page, so it can also go to a new tab. */
  href?: string;
  run?: () => void;
};

export function Checkbox({ checked, mixed }: { checked: boolean; mixed?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-[13px] shrink-0 items-center justify-center rounded-4 ${checked || mixed ? "bg-control-primary text-text-inverse" : "border-[1.5px] border-fill-tertiary"}`}
    >
      {mixed ? <span className="h-[1.5px] w-1.5 bg-current" /> : checked && <Icon name="check" size={10} />}
    </span>
  );
}

/** Palermo's dropdown: 12px corners, 4px padding, 34px rows, no enter animation. Groups are split by a line. */
export function Menu({
  label,
  groups,
  width = 208,
  gap = 4,
  className,
  tabIndex,
  onClosed,
  children,
}: {
  label: string;
  groups: MenuItem[][];
  width?: number;
  /** Between the button and the menu. */
  gap?: number;
  className: string;
  tabIndex?: number;
  onClosed?: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // A click outside only closes it, and the keyboard goes back to the button.
  useEffect(() => {
    if (!open) return;
    return onPressAway([menu.current, button.current], () => {
      menu.current?.hidePopover();
      button.current?.focus({ preventScroll: true });
    });
  }, [open]);

  function place() {
    const at = button.current!.getBoundingClientRect();
    const height = groups.flat().length * 34 + (groups.length - 1) * 9 + 8;
    const below = at.bottom + gap + height < innerHeight - 8;
    menu.current!.style.top = `${below ? at.bottom + gap : Math.max(8, at.top - height - gap)}px`;
    menu.current!.style.left = `${Math.max(8, at.right - width)}px`;
  }

  function onKeyDown(event: KeyboardEvent) {
    // The list behind listens for the same keys.
    event.stopPropagation();
    if (event.key === "Tab") return menu.current?.hidePopover();
    const rows = [...(menu.current?.querySelectorAll<HTMLElement>("[data-item]") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    rows[(to + rows.length) % rows.length]?.focus();
  }

  const role = (item: MenuItem) => (item.checked === undefined ? "menuitem" : "menuitemradio");

  return (
    <>
      <button
        ref={button}
        type="button"
        tabIndex={tabIndex}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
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
        style={{ width }}
        onBeforeToggle={(event) => {
          if (event.newState !== "open") return;
          flushSync(() => setOpen(true));
          place();
        }}
        onToggle={(event) => {
          if (event.newState === "open") return menu.current?.querySelector<HTMLElement>("[data-item]")?.focus();
          setOpen(false);
          onClosed?.();
        }}
        onKeyDown={onKeyDown}
        className="fixed inset-auto m-0 rounded-12 bg-bg-primary p-1 text-text-primary shadow-menu"
      >
        {open &&
          groups.map((items, index) => (
            <Fragment key={index}>
              {index > 0 && <div role="separator" className="-mx-1 my-1 h-px bg-fill-quaternary" />}
              {items.map((item) => {
                const inner = (
                  <>
                    {item.icon && <Icon name={item.icon} className={item.danger ? "" : "text-text-secondary"} />}
                    <span className="grow truncate">{item.label}</span>
                    {item.checked && <Icon name="check" className="text-text-secondary" />}
                  </>
                );
                const className = `flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary ${item.danger ? "text-red-base" : ""}`;
                return item.href ? (
                  <a key={item.label} data-item role="menuitem" href={item.href} target="_blank" rel="noreferrer" onClick={() => menu.current?.hidePopover()} className={className}>
                    {inner}
                  </a>
                ) : (
                  <button
                    key={item.label}
                    data-item
                    type="button"
                    role={role(item)}
                    aria-checked={item.checked}
                    onClick={() => {
                      menu.current?.hidePopover();
                      item.run?.();
                    }}
                    className={className}
                  >
                    {inner}
                  </button>
                );
              })}
            </Fragment>
          ))}
      </div>
    </>
  );
}
