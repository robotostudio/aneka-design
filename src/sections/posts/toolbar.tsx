"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Filter } from "./filter";
import { writeHref } from "./format";
import { Menu } from "./menu";
import { categories, people } from "./samples";
import { setLayout, show, useLayout, useView, type View } from "./store";

const tabs = [
  ["all", "All"],
  ["draft", "Drafts"],
  ["published", "Published"],
] as const;
const pills = [
  ["all", "All"],
  ["mine", "My posts"],
  ["starred", "Favorites"],
] as const;
const layouts = [
  ["grid", "Grid view", "layout-grid"],
  ["list", "List view", "list"],
] as const;
const sorts: Record<View["sort"], string> = { edited: "Last edited", title: "Title" };

/**
 * A button that widens into a field. "/" opens it from anywhere on the page.
 * `strip` is the one beside the filters. It takes over while the title bar is scrolled away.
 */
export function Search({ strip = false }: { strip?: boolean }) {
  const { query } = useView();
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wide = open || Boolean(query);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, dialog, [contenteditable]");
      if (event.key !== "/" || typing) return;
      const away = Boolean(input.current?.closest("main[data-away]"));
      if (away !== strip) return;
      event.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [strip]);

  return (
    <label
      data-tip={wide ? undefined : "Search"}
      data-keys="/"
      data-strip-search={strip || undefined}
      className={`${strip ? "invisible opacity-0 focus-within:visible focus-within:opacity-100 [[data-away]_&]:visible [[data-away]_&]:opacity-100" : ""} flex h-7 cursor-text items-center gap-1.5 overflow-hidden rounded-8 px-1.5 font-medium text-text-secondary transition-[width,background-color,opacity] duration-250 ease-out motion-reduce:transition-none ${wide ? "w-50 bg-control-bg shadow-ring" : `${strip ? "w-7" : "w-20"} hover:bg-bg-tertiary`}`}
    >
      <Icon name="search" />
      <input
        ref={input}
        type="text"
        aria-label="Search posts"
        value={query}
        placeholder={wide ? "Title or URL" : "Search"}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => show({ query: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            show({ query: "" });
            event.currentTarget.blur();
          }
          if (event.key === "ArrowDown") {
            event.preventDefault();
            document.querySelector<HTMLElement>("[data-post]")?.focus();
          }
        }}
        className="min-w-0 grow truncate bg-transparent text-text-primary outline-none placeholder:text-text-secondary"
      />
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => show({ query: "" })} className="text-text-tertiary hover:text-text-primary">
          <Icon name="close" size={14} />
        </button>
      )}
    </label>
  );
}

function Tab({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
        <button
          type="button"
          aria-pressed={on}
          onClick={onClick}
          className="relative shrink-0 font-medium text-text-secondary after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 hover:text-text-primary aria-pressed:text-text-primary aria-pressed:after:bg-control-primary"
        >
          {label}
        </button>
  );
}

const tabRow = "-mt-1 flex h-10 gap-4 border-b border-fill-quaternary px-6";

export function StatusTabs() {
  const { tab } = useView();
  return (
    <div className={tabRow}>
      {tabs.map(([value, label]) => (
        <Tab key={value} label={label} on={tab === value} onClick={() => show({ tab: value })} />
      ))}
    </div>
  );
}

/** Everything in one row: status and favorites as tabs, then the filters. "My posts" is Written by, You. */
export function OneRow({ filters }: { filters: boolean }) {
  const { tab, pill, by } = useView();
  const favorites = pill === "starred";
  useEffect(() => {
    // Set in the two-row version, where it has its own button. Here it would be hidden.
    if (pill === "mine") show({ pill: "all", by: by.length ? by : ["You"] });
  }, [pill, by]);
  return (
    <div className={tabRow}>
      {tabs.map(([value, label]) => (
        <Tab key={value} label={label} on={!favorites && tab === value} onClick={() => show({ tab: value, pill: "all" })} />
      ))}
      <Tab label="Favorites" on={favorites} onClick={() => show({ tab: "all", pill: "starred" })} />
      {filters && (
        <div className="flex min-w-0 grow items-center justify-end gap-2">
          <Controls />
        </div>
      )}
    </div>
  );
}

/** `inset` lines the controls up with what's inside a row, not with its edge. */
export function Filters({ inset }: { inset: boolean }) {
  const view = useView();
  const grid = useLayout() === "grid";
  return (
    <div className={`sticky top-[var(--bar,84px)] z-19 -my-2 flex min-h-11 shrink-0 flex-wrap items-center gap-2 py-2 ${inset ? "px-4" : ""}`}>
      {/* The strip behind, edge to edge. It only shows once there are posts under it. */}
      <div
        aria-hidden
        className={`absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 border-b border-transparent [[data-stuck]_&]:border-fill-quaternary [[data-stuck]_&]:backdrop-blur-[8px] ${grid ? "[[data-stuck]_&]:bg-bg-primary/85" : "[[data-stuck]_&]:bg-bg-primary/70"}`}
      />
      <div className="flex gap-1.5">
        {pills.map(([value, label]) => (
          <Button key={value} mode={view.pill === value ? "tertiary" : "ghost"} aria-pressed={view.pill === value} className={view.pill === value ? "" : "text-text-tertiary"} onClick={() => show({ pill: value })}>
            {label}
          </Button>
        ))}
      </div>
      <div className="grow" />
      <Search strip />
      {/* New post, while the title bar is scrolled away. Sits after search, which opens to the left. */}
      <Link
        href={writeHref}
        aria-label="New post"
        data-tip="New post"
        className="invisible flex size-7 items-center justify-center rounded-8 opacity-0 transition-opacity duration-250 ease-out hover:bg-bg-tertiary motion-reduce:transition-none [[data-away]_&]:visible [[data-away]_&]:opacity-100"
      >
        <Icon name="plus" />
      </Link>
      <Controls />
    </div>
  );
}

function Controls() {
  const view = useView();
  const layout = useLayout();
  return (
    <>
      <Filter
        name="Category"
        nouns={["category", "categories"]}
        all="Showing all categories"
        options={categories}
        chosen={view.category}
        onChange={(category) => show({ category })}
      />
      <Filter
        name="Written by"
        nouns={["person", "people"]}
        all="Showing everyone"
        people
        options={people}
        chosen={view.by}
        onChange={(by) => show({ by })}
      />
      <Menu
        label={`Sort: ${sorts[view.sort]}`}
        groups={[(Object.keys(sorts) as View["sort"][]).map((sort) => ({ label: sorts[sort], checked: view.sort === sort, run: () => show({ sort }) }))]}
        width={249}
        gap={10}
        className="group/sort flex h-7 items-center overflow-hidden rounded-8 font-medium shadow-ring"
      >
        <span className="flex h-full items-center px-2 group-hover/sort:bg-bg-tertiary group-aria-expanded/sort:bg-bg-tertiary">Sort</span>
        <span className="flex h-full items-center border-l border-border-gray bg-bg-secondary px-2 group-hover/sort:bg-bg-tertiary group-aria-expanded/sort:bg-bg-tertiary">
          {sorts[view.sort]}
        </span>
      </Menu>
      <span aria-hidden className="h-4 w-px bg-fill-quaternary" />
      <div className="flex gap-0.5">
        {layouts.map(([value, label, icon]) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            data-tip={label}
            aria-pressed={layout === value}
            onClick={() => setLayout(value)}
            className="flex size-7 items-center justify-center rounded-full text-text-secondary hover:text-text-primary aria-pressed:bg-bg-tertiary aria-pressed:text-text-primary"
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
    </>
  );
}
