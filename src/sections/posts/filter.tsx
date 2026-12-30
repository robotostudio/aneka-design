"use client";

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/icon";
import { onPressAway } from "@/lib/press-away";
import { fold } from "./format";
import { Checkbox } from "./menu";

const width = 249;
const rowHeight = 34;
/** The most rows before the list scrolls. */
const tallest = 8;

const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full border border-bg-base bg-bg-primary text-[8px] leading-none font-medium text-text-secondary">
      {initials(name)}
    </span>
  );
}

const part = "flex h-7 items-center font-medium aria-expanded:bg-bg-tertiary";

/**
 * Profound's filter. Dashed until it has a value, then name, value, remove.
 * The menu stays open, and stays put, while you tick. What was already chosen moves to the top the next time it opens.
 */
export function Filter({
  name,
  nouns: [one, many],
  all,
  options,
  chosen,
  people = false,
  onChange,
}: {
  name: string;
  /** For the count, such as "1 person" and "2 people". */
  nouns: [string, string];
  /** What the menu says when nothing is chosen. */
  all: string;
  options: string[];
  chosen: string[];
  /** Adds initials and a search. */
  people?: boolean;
  onChange: (next: string[]) => void;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const nameButton = useRef<HTMLButtonElement>(null);
  const valueButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pinned, setPinned] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  // A click outside only closes it, and the keyboard goes back to the button.
  useEffect(() => {
    if (!open) return;
    return onPressAway([root.current], () => {
      menu.current?.hidePopover();
      (valueButton.current ?? nameButton.current)?.focus({ preventScroll: true });
    });
  }, [open]);

  const on = chosen.length > 0;
  const find = fold(query.trim());
  const ordered = [...options.filter((option) => pinned.includes(option)), ...options.filter((option) => !pinned.includes(option))];
  const rows = ordered.filter((option) => !find || fold(option).includes(find));
  const split = find || pinned.length === options.length ? 0 : pinned.length;
  const count = `${chosen.length} ${chosen.length === 1 ? one : many}`;

  const toggle = (option: string) => onChange(chosen.includes(option) ? chosen.filter((each) => each !== option) : [...chosen, option]);

  function place() {
    const at = (valueButton.current ?? nameButton.current)!.getBoundingClientRect();
    const list = Math.min(options.length, tallest) * rowHeight + 8 + (chosen.length ? 9 : 0);
    const height = list + 35 + (people ? 36 : 0);
    const below = at.bottom + 10 + height < innerHeight - 8;
    menu.current!.style.top = `${below ? at.bottom + 10 : Math.max(8, at.top - height - 10)}px`;
    menu.current!.style.left = `${Math.max(8, at.right - width)}px`;
  }

  function move(to: number) {
    if (!rows.length) return;
    const next = (to + rows.length) % rows.length;
    flushSync(() => setActive(next));
    menu.current?.querySelector(`[data-at="${next}"]`)?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: KeyboardEvent) {
    // The list behind listens for the same keys.
    event.stopPropagation();
    if (event.key === "Tab" && !event.shiftKey && on) return;
    if (event.key === "Tab") return menu.current?.hidePopover();
    if (event.target instanceof HTMLButtonElement) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(active + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.nativeEvent.isComposing) return;
    if ((event.key === "Enter" || (event.key === " " && !people)) && rows[active]) {
      event.preventDefault();
      toggle(rows[active]);
    }
  }

  const list = {
    role: "listbox",
    "aria-multiselectable": true,
    "aria-label": name,
    id: `${id}-list`,
  } as const;
  const current = rows[active] ? `${id}-${active}` : undefined;

  return (
    <div ref={root} className={`group/filter relative flex items-center ${on ? "rounded-8 shadow-ring" : ""}`}>
      <button
        ref={nameButton}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        popoverTarget={id}
        onKeyDown={(event) => event.stopPropagation()}
        className={`${part} ${on ? "rounded-l-8 px-2 hover:bg-bg-tertiary" : "rounded-8 border border-dashed border-fill-tertiary px-[7px] text-text-secondary hover:bg-bg-quaternary"}`}
      >
        {name}
      </button>
      {on && (
        <>
          <button
            ref={valueButton}
            type="button"
            aria-label={`${name}: ${chosen.join(", ")}`}
            aria-expanded={open}
            popoverTarget={id}
            onKeyDown={(event) => event.stopPropagation()}
            className={`peer/value ${part} gap-1.5 border-l border-border-gray bg-bg-secondary px-2 hover:bg-bg-tertiary`}
          >
            {people && (
              <span className="flex -space-x-1">
                {chosen.slice(0, 3).map((person) => (
                  <Avatar key={person} name={person} />
                ))}
              </span>
            )}
            <span className="flex">
              <span className="max-w-36 truncate">{chosen[0]}</span>
              {chosen.length > 1 && <span className="tabular-nums">&nbsp;+{chosen.length - 1}</span>}
            </span>
          </button>
          {chosen.length > 1 && !open && (
            <span
              aria-hidden
              className="pointer-events-none invisible absolute top-full left-1/2 z-20 mt-1.5 w-max max-w-80 -translate-x-1/2 rounded-8 bg-bg-tertiary px-2 py-1.5 opacity-0 transition-opacity duration-150 peer-hover/value:visible peer-hover/value:opacity-100 peer-hover/value:delay-300 peer-focus-visible/value:visible peer-focus-visible/value:opacity-100 motion-reduce:transition-none"
            >
              {chosen.join(", ")}
            </span>
          )}
          <button
            type="button"
            aria-label={`Clear ${name.toLowerCase()}`}
            onClick={() => {
              onChange([]);
              nameButton.current?.focus();
            }}
            className="flex size-7 items-center justify-center rounded-r-8 border-l border-border-gray bg-bg-secondary text-[#75736f] hover:bg-bg-tertiary hover:text-text-primary"
          >
            <Icon name="close" />
          </button>
        </>
      )}

      <div
        ref={menu}
        id={id}
        popover="auto"
        style={{ width }}
        onBeforeToggle={(event) => {
          if (event.newState !== "open") return;
          flushSync(() => {
            setPinned(chosen);
            setQuery("");
            setActive(0);
            setOpen(true);
          });
          place();
        }}
        onToggle={(event) => {
          if (event.newState === "open") menu.current?.querySelector<HTMLElement>("[data-start]")?.focus();
          else setOpen(false);
        }}
        onKeyDown={onKeyDown}
        className="fixed inset-auto m-0 overflow-hidden rounded-12 bg-bg-primary p-0 text-text-primary shadow-menu"
      >
        {open && (
          <>
            {people && (
              <div className="flex h-9 items-center gap-2 border-b border-fill-quaternary px-2.5">
                <Icon name="search" className="text-fill-tertiary" />
                <input
                  data-start
                  role="combobox"
                  aria-label={`Search ${many}`}
                  aria-expanded
                  aria-controls={`${id}-list`}
                  aria-activedescendant={current}
                  value={query}
                  placeholder={`Search ${many}...`}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  className="min-w-0 grow bg-transparent outline-none placeholder:text-text-tertiary"
                />
              </div>
            )}
            {rows.length ? (
              <div
                {...list}
                {...(people ? {} : { "data-start": true, tabIndex: 0, "aria-activedescendant": current })}
                style={{ maxHeight: tallest * rowHeight + 17 }}
                className="overflow-y-auto p-1 outline-none"
              >
                {rows.map((option, index) => (
                  <Fragment key={option}>
                    {split > 0 && index === split && <div role="separator" className="-mx-1 my-1 h-px bg-fill-quaternary" />}
                    <div
                      id={`${id}-${index}`}
                      data-at={index}
                      role="option"
                      aria-selected={chosen.includes(option)}
                      onPointerMove={() => index !== active && setActive(index)}
                      // Keeps the cursor in the search.
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => toggle(option)}
                      className={`flex h-8.5 cursor-pointer items-center gap-2 rounded-8 px-2 font-medium ${index === active ? "bg-bg-tertiary" : ""}`}
                    >
                      <Checkbox checked={chosen.includes(option)} />
                      {people && <Avatar name={option} />}
                      <span className="min-w-0 grow truncate">{option}</span>
                      {index === active && (
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-label={`Only ${option}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            onChange([option]);
                          }}
                          className="h-5.5 rounded-6 border border-fill-quaternary bg-bg-base px-1.5 text-[12px] leading-4 font-normal hover:bg-bg-quaternary"
                        >
                          only
                        </button>
                      )}
                    </div>
                  </Fragment>
                ))}
              </div>
            ) : (
              <p role="status" className="py-5 text-center text-text-secondary">
                No {many} found.
              </p>
            )}
            <div className="flex h-[35px] items-center justify-between border-t border-fill-quaternary pr-3.5 pl-1">
              {on ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([]);
                      menu.current?.querySelector<HTMLElement>("[data-start]")?.focus();
                    }}
                    className="h-7 rounded-8 px-2 font-medium text-text-secondary hover:text-text-primary"
                  >
                    Clear all
                  </button>
                  <span role="status" className="text-text-tertiary tabular-nums">
                    {count}
                  </span>
                </>
              ) : (
                <span className="px-2 text-text-tertiary">{all}</span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
