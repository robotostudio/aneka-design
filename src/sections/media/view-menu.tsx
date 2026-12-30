"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { onPressAway } from "@/lib/press-away";
import { Checkbox } from "@/sections/posts/menu";

const sorts = { newest: "Newest", oldest: "Oldest", title: "Title" };
export type View = { layout: "grid" | "list"; sort: keyof typeof sorts; by: string[] };

const width = 249;

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="border-t border-fill-quaternary p-1">
      <p className="flex h-7 items-center px-2 text-[12px] leading-4 text-text-tertiary">{label}</p>
      {children}
    </div>
  );
}

const row = "flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary";

/**
 * How the library looks: layout, order and whose files. They're set now and then, so they share one button
 * and leave the header to Search and Upload.
 */
export function ViewMenu({ view, people, onChange }: { view: View; people: string[]; onChange: (change: Partial<View>) => void }) {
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

  function onKeyDown(event: KeyboardEvent) {
    // The grid behind listens for the same keys.
    event.stopPropagation();
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const all = [...(menu.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]?.focus();
  }

  return (
    <>
      <Button ref={button} mode="ghost" start={<Icon name="sliders" />} aria-haspopup="dialog" popoverTarget={id}>
        View
      </Button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="dialog"
        aria-label="View"
        style={{ width }}
        onBeforeToggle={(event) => {
          if (event.newState !== "open") return;
          const at = button.current!.getBoundingClientRect();
          menu.current!.style.top = `${at.bottom + 10}px`;
          menu.current!.style.left = `${Math.max(8, at.right - width)}px`;
        }}
        onToggle={(event) => {
          setOpen(event.newState === "open");
          if (event.newState === "open") menu.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
        }}
        onKeyDown={onKeyDown}
        className="fixed inset-auto m-0 rounded-12 bg-bg-primary p-0 text-text-primary shadow-menu"
      >
        <div role="radiogroup" aria-label="Layout" className="m-2 flex rounded-8 bg-bg-secondary p-0.5 shadow-ring">
          {(["grid", "list"] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              role="radio"
              aria-checked={view.layout === layout}
              onClick={() => onChange({ layout })}
              className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-6 font-medium text-text-secondary hover:text-text-primary aria-checked:bg-bg-quaternary aria-checked:text-text-primary"
            >
              <Icon name={layout === "grid" ? "layout-grid" : "list"} />
              {layout === "grid" ? "Grid" : "List"}
            </button>
          ))}
        </div>
        <Group label="Sort by">
          {(Object.keys(sorts) as View["sort"][]).map((sort) => (
            <button key={sort} type="button" role="radio" aria-checked={view.sort === sort} onClick={() => onChange({ sort })} className={row}>
              <span className="grow">{sorts[sort]}</span>
              {view.sort === sort && <Icon name="check" className="text-text-tertiary" />}
            </button>
          ))}
        </Group>
        <Group label="Uploaded by">
          {people.map((person) => {
            const checked = view.by.includes(person);
            return (
              <button
                key={person}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onChange({ by: checked ? view.by.filter((one) => one !== person) : [...view.by, person] })}
                className={row}
              >
                <Checkbox checked={checked} />
                <span className="min-w-0 grow truncate">{person}</span>
              </button>
            );
          })}
        </Group>
      </div>
    </>
  );
}
