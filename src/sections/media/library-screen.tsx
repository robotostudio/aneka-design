"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { AskMedia } from "./ask/ask-media";
import { NextStep } from "./ask/next-step";
import { FileDialog } from "./file-dialog";
import { Filter } from "@/sections/posts/filter";
import { named } from "@/sections/posts/format";
import { readFile } from "./files";
import { linkTo, matches } from "./format";
import { LabControls } from "./lab-controls";
import { DropHint, Empty, moveInGrid, useDrop } from "./shared";
import { add, dismiss, limits, type MediaItem, moveToTrash, needsAlt, restore, retry, useMedia } from "./store";
import { Row, Tile } from "./tile";
import { useFlip } from "./use-flip";
import { ViewMenu, type View } from "./view-menu";
import s from "./media.module.css";

const tabs = [
  ["all", "All"],
  ["image", "Images"],
  ["video", "Videos"],
  ["alt", "Needs alt text"],
] as const;
type Tab = (typeof tabs)[number][0];
const none: MediaItem[] = [];

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wide = open || Boolean(value);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, dialog");
      if (event.key !== "/" || typing) return;
      event.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <label
      data-tip={wide ? undefined : "Search"}
      data-keys="/"
      className={`flex h-7 cursor-text items-center gap-1.5 overflow-hidden rounded-8 px-1.5 font-medium text-text-secondary transition-[width,background-color] duration-250 ease-out motion-reduce:transition-none ${wide ? "w-60 bg-control-bg shadow-ring" : "w-20 hover:bg-bg-tertiary"}`}
    >
      <Icon name="search" />
      <input
        ref={input}
        type="text"
        aria-label="Search media"
        value={value}
        placeholder={wide ? "Title, file name, alt text or caption" : "Search"}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          onChange("");
          event.currentTarget.blur();
        }}
        className="min-w-0 grow truncate bg-transparent text-text-primary outline-none placeholder:text-text-secondary"
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="text-text-tertiary hover:text-text-primary">
          <Icon name="close" size={14} />
        </button>
      )}
    </label>
  );
}

/** Palermo's tabs: a 2px line that slides to the one you pick. */
function Tabs({ value, onChange, toCheck, kinds = tabs }: { value: Tab; onChange: (value: Tab) => void; toCheck: number; kinds?: readonly (readonly [Tab, string])[] }) {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const tab = root.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!tab || !line.current) return;
    line.current.style.width = `${tab.offsetWidth}px`;
    line.current.style.transform = `translateX(${tab.offsetLeft}px)`;
  }, [value, toCheck]);
  return (
    <div ref={root} className="relative flex h-full gap-4">
      {kinds.map(([tab, label]) => (
        <button
          key={tab}
          type="button"
          aria-pressed={value === tab}
          onClick={() => onChange(tab)}
          className="flex items-center gap-1.5 font-medium text-text-secondary hover:text-text-primary aria-pressed:text-text-primary"
        >
          {label}
          {tab === "alt" && toCheck > 0 && <span className="text-text-tertiary tabular-nums">{toCheck}</span>}
        </button>
      ))}
      <span
        ref={line}
        aria-hidden
        className="absolute -bottom-px left-0 h-0.5 bg-control-primary transition-[transform,width] duration-150 ease-out motion-reduce:transition-none"
      />
    </div>
  );
}

/** `lab` adds the controls for trying states. `ask` floats the AI Marketer bar over the pictures, with Upload beside it instead of in the header. */
export function LibraryScreen({ ask = false, lab = false }: { ask?: boolean; lab?: boolean }) {
  const all = useMedia();
  const items = (all ?? none).filter((item) => !item.deleted && !item.aside);

  const [kind, setKind] = useState<Tab>("all");
  const [by, setBy] = useState<string[]>([]);
  const [sort, setSort] = useState<View["sort"]>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");

  const [open, setOpen] = useState<{ id: string; ids: string[]; checking: boolean; from?: DOMRect }>();
  const deleted = useRef<MediaItem[]>([]);
  const [leaving, setLeaving] = useState<string[]>([]);
  /** Fading out now, each with the timer that finishes it. */
  const going = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [toast, setToast] = useState<{ text: string; undo?: () => void }>();
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState<string>();

  const bar = useRef<{ ask: (ask: string) => void }>(null);
  const picker = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  useFlip(grid, items.map((item) => item.id).join() + view);

  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(() => setToast(undefined), toast.undo ? 5000 : 2500);
    return () => clearTimeout(timer);
  }, [toast, held]);

  const upload = async (files: File[]) => {
    if (!files.length || open) return;
    const read = await Promise.all(files.map(readFile));
    // New files land at the top, so show the view they land in.
    setKind("all");
    setBy([]);
    setSort("newest");
    setQuery("");
    add(read);
  };
  const over = useDrop(upload);

  const shown = items
    .filter(
      (item) =>
        (kind === "all" || (kind === "alt" ? needsAlt(item) : item.kind === kind)) &&
        (!by.length || by.includes(item.by)) &&
        matches(item, query),
    )
    .sort((a, b) => (sort === "title" ? a.title.localeCompare(b.title) : sort === "oldest" ? a.at - b.at : b.at - a.at));

  const toCheck = items.filter(needsAlt).length;
  const moving = items.filter((item) => item.upload?.status === "uploading" || item.upload?.status === "waiting").length;
  const refused = items.filter((item) => item.upload?.status === "refused");
  const failed = items.filter((item) => item.upload?.status === "failed");
  const people = [...new Set(items.map((item) => item.by))];
  const current = shown.some((item) => item.id === focused) ? focused : shown[0]?.id;
  const openItem = open && items.find((item) => item.id === open.id);
  const filtered = kind !== "all" || by.length > 0 || query.trim();

  const focusTile = (id?: string) => id && grid.current?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(id)}"]`)?.focus();

  function openFile(id: string) {
    const ids = shown.filter((item) => !item.upload).map((item) => item.id);
    const tile = grid.current?.querySelector(`[data-flip="${CSS.escape(id)}"] [data-picture]`);
    setOpen({ id, ids, checking: kind === "alt", from: tile?.getBoundingClientRect() });
  }

  function closeFile() {
    const id = open?.id;
    setOpen(undefined);
    // The file may have changed while it was open, so go back to that one's tile.
    requestAnimationFrame(() => focusTile(id));
  }

  /** Every press counts: the next file is ready for the next press while this one is still fading. */
  function remove(item: MediaItem) {
    if (going.current.has(item.id)) return;
    const stays = (other?: MediaItem) => other && !going.current.has(other.id);
    const at = shown.findIndex((other) => other.id === item.id);
    const neighbour = shown.slice(at + 1).find(stays) ?? shown.slice(0, Math.max(0, at)).findLast(stays);
    if (open) requestAnimationFrame(() => focusTile(neighbour?.id));
    else focusTile(neighbour?.id);
    setOpen(undefined);
    deleted.current.push(item);
    going.current.set(
      item.id,
      setTimeout(() => {
        going.current.delete(item.id);
        setLeaving([...going.current.keys()]);
        moveToTrash([item.id]);
      }, 220),
    );
    setLeaving([...going.current.keys()]);
    setToast({ text: `Moved ${named(item)} to Trash`, undo });
  }

  function undo() {
    const item = deleted.current.pop();
    if (!item) return;
    // It may not have finished leaving.
    clearTimeout(going.current.get(item.id));
    going.current.delete(item.id);
    setLeaving([...going.current.keys()]);
    restore([item.id]);
    setToast(undefined);
    requestAnimationFrame(() => focusTile(item.id));
  }

  // Deleting doesn't ask, so ⌘Z brings a file back even after the message has gone.
  const undoNow = useRef(undo);
  useEffect(() => {
    undoNow.current = undo;
  });
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, dialog");
      if (event.key.toLowerCase() !== "z" || !(event.metaKey || event.ctrlKey) || event.shiftKey || typing) return;
      event.preventDefault();
      undoNow.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  async function copy(item: MediaItem) {
    await navigator.clipboard.writeText(linkTo(item));
    setToast({ text: "Link copied" });
  }

  function onGridKey(event: KeyboardEvent) {
    const tiles = [...(grid.current?.querySelectorAll<HTMLElement>("[data-tile]") ?? [])];
    const at = tiles.findIndex((tile) => tile === document.activeElement);
    if (at < 0) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      // Holding the key down isn't pressing it again, and would empty the library.
      if (event.repeat) return;
      const item = shown[at];
      if (item.upload) dismiss([item.id]);
      else remove(item);
      return;
    }
    moveInGrid(event, tiles);
  }

  const uploadButton = (
    <Button mode="primary" start={<Icon name="upload" />} title={limits} onClick={() => picker.current?.click()}>
      Upload files
    </Button>
  );

  // An empty library has its own Upload in the middle, and nothing to ask about yet.
  const floating = ask && items.length > 0;

  /** Shows one file wherever the list is, and lights it so you can find it. */
  function reveal(id: string) {
    setKind("all");
    setBy([]);
    setQuery("");
    requestAnimationFrame(() => {
      const tile = grid.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(id)}"]`);
      if (!tile) return;
      // Near the top, clear of the header and above the panel.
      tile.style.scrollMarginTop = "108px";
      tile.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      tile.animate([{ boxShadow: "0 0 0 2px var(--color-blue-base)", offset: 0.7 }, {}], { duration: 2400, easing: "ease-out" });
    });
  }

  const Shape = view === "grid" ? Tile : Row;

  return (
    <AppShell>
      <header className={`sticky top-0 z-20 shrink-0 backdrop-blur-[8px] ${view === "grid" ? "bg-bg-primary/85" : "bg-bg-primary/70"}`}>
        <div className="flex h-12 items-center gap-2 px-6">
          <h1 className="text-[18px] leading-6 font-semibold tracking-[-0.25px]">Media</h1>
          <div role="status" className="flex grow items-center gap-1 pl-1 text-text-secondary tabular-nums">
            {moving > 0 && `Uploading ${moving} ${moving === 1 ? "file" : "files"}`}
            {!moving && refused.length + failed.length > 0 && (
              <>
                {refused.length + failed.length} didn’t upload
                {/* Clearing leaves the ones that can still be tried again. */}
                {failed.length > 0 ? (
                  <Button size="small" mode="ghost" onClick={() => failed.forEach((item) => retry(item.id))}>
                    Try {failed.length === 1 ? "one" : failed.length} again
                  </Button>
                ) : (
                  <Button size="small" mode="ghost" onClick={() => dismiss(refused.map((item) => item.id))}>
                    Clear
                  </Button>
                )}
              </>
            )}
          </div>
          <Search value={query} onChange={setQuery} />
          {items.length > 0 && (
            <ViewMenu
              view={{ layout: view, sort, by }}
              people={people}
              onChange={(change) => {
                if (change.layout) setView(change.layout);
                if (change.sort) setSort(change.sort);
                if (change.by) setBy(change.by);
              }}
            />
          )}
          {!floating && uploadButton}
        </div>
        <div className="-mt-1 flex h-10 items-center border-b border-fill-quaternary px-6">
          {/* With the bar, a suggestion does the work of the last tab. */}
          <Tabs value={kind} onChange={setKind} toCheck={toCheck} kinds={ask ? tabs.slice(0, 3) : tabs} />
          <div className="grow" />
          {/* Only here while it's narrowing the list, so you can see why files are missing. */}
          {by.length > 0 && (
            <Filter
              name="Uploaded by"
              nouns={["person", "people"]}
              all="Showing everyone"
              people
              options={people}
              chosen={by}
              onChange={setBy}
            />
          )}
        </div>
      </header>

      <div className={`flex grow flex-col px-6 ${floating ? "pb-44" : "pb-16"} ${view === "list" ? "pt-4" : "pt-6"}`}>
        {!all ? (
          <div aria-label="Loading media" className={`grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4 ${s.skeleton}`}>
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-12 shadow-ring">
                <div className="aspect-video bg-fill-quaternary" />
                <div className="h-19 px-4 pt-4">
                  <div className="h-3.5 w-32 rounded-4 bg-fill-quaternary" />
                  <div className="mt-3 h-3.5 w-24 rounded-4 bg-fill-quaternary" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <Empty icon="image" title="No media yet" body="Drop files anywhere on this page.">
            {uploadButton}
            <p className="mt-4 text-[12px] leading-4 text-text-tertiary">{limits}</p>
          </Empty>
        ) : (
          <>
            {floating && !query.trim() && <NextStep items={items} onAct={(next) => bar.current?.ask(next)} />}
            {shown.length === 0 && kind === "alt" && !query.trim() && !by.length ? (
              <Empty icon="check" title="All pictures described" body="New ones show up here until someone checks their alt text." />
            ) : shown.length === 0 ? (
              <Empty
                icon="search"
                title="No files found"
                body={query.trim() ? `Nothing matches “${query.trim()}” in titles, file names, alt text or captions.` : "Nothing matches these filters."}
              >
                {filtered && (
                  <Button
                    onClick={() => {
                      setKind("all");
                                        setBy([]);
                      setQuery("");
                    }}
                  >
                    {query.trim() && kind === "all" && !by.length ? "Clear search" : "Clear filters"}
                  </Button>
                )}
              </Empty>
            ) : (
              <ul
                ref={grid}
                aria-label="Files"
                onKeyDown={onGridKey}
                className={view === "grid" ? "relative grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4" : "relative flex flex-col gap-px"}
              >
                {shown.map((item) => (
                  <Shape
                    key={item.id}
                    item={item}
                    query={query}
                    current={item.id === current}
                    leaving={leaving.includes(item.id)}
                    onFocus={() => setFocused(item.id)}
                    onOpen={() => openFile(item.id)}
                    onDescribe={floating ? () => bar.current?.ask(`Describe “${item.title}”`) : undefined}
                    menu={[
                      { label: "Open", icon: "eye", run: () => openFile(item.id) },
                      { label: "Copy link", icon: "link", run: () => void copy(item) },
                      { label: "Move to Trash", icon: "trash", danger: true, keys: "⌫", run: () => remove(item) },
                    ]}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <input
        ref={picker}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          void upload([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />

      {over && <DropHint className="fixed inset-y-1.5 right-1.5 left-(--panel-left) rounded-12" />}

      {open && openItem && (
        <FileDialog
          item={openItem}
          items={items}
          ids={open.ids}
          checking={open.checking}
          from={open.from}
          onGo={(id) => setOpen({ ...open, id })}
          onClose={closeFile}
          onDelete={() => remove(openItem)}
        />
      )}

      {floating && <div aria-hidden className={`pointer-events-none fixed right-1.5 bottom-1.5 left-(--panel-left) z-30 h-44 rounded-b-12 ${s.shade}`} />}
      <div className="pointer-events-none fixed right-1.5 bottom-6.5 left-(--panel-left) z-40 flex flex-col items-center gap-2 px-6">
        <div role="status">
          {toast && (
            <div
              onPointerEnter={() => setHeld(true)}
              onPointerLeave={() => setHeld(false)}
              className={`pointer-events-auto flex h-10 max-w-100 items-center gap-3 rounded-12 bg-bg-secondary px-4 shadow-popover ${s.toast}`}
            >
              <span className="truncate">{toast.text}</span>
              {toast.undo && (
                <Button size="small" mode="tertiary" className="-mr-2" onClick={toast.undo}>
                  Undo
                </Button>
              )}
            </div>
          )}
        </div>
        {floating && (
          <div className="flex max-w-full items-end gap-2">
            <div className={`min-w-0 rounded-16 ${s.halo}`}>
              <AskMedia ref={bar} onReveal={reveal} onUpload={() => picker.current?.click()} />
            </div>
            <button
              type="button"
              data-tip={limits}
              onClick={() => picker.current?.click()}
              className="pointer-events-auto flex h-12 shrink-0 items-center gap-2 rounded-16 bg-control-primary px-4 text-[14px] leading-5.5 font-medium text-text-inverse shadow-[0_8px_8px_0_rgb(0_0_0/10%),0_16px_48px_0_rgb(0_0_0/16%)] hover:opacity-90"
            >
              <Icon name="upload" />
              Upload
            </button>
          </div>
        )}
      </div>
      {lab && <LabControls />}
    </AppShell>
  );
}
