"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Tooltips } from "@/sections/write/tooltips";
import { readFile } from "./files";
import { matches } from "./format";
import { PickTile } from "./pick-tile";
import { DropHint, Empty, moveInGrid, useDrop } from "./shared";
import { add, dismiss, limits, needsAlt, useMedia, type MediaItem } from "./store";
import { useFlip } from "./use-flip";
import s from "./media.module.css";

export type PickedMedia = Pick<MediaItem, "id" | "kind" | "src" | "width" | "height" | "alt" | "decorative" | "caption" | "name" | "duration"> & {
  /** Alt text nobody has checked yet. Only set when `alt` is empty. */
  suggestion?: string;
};

const words = {
  all: { title: "Add media", prompt: "Select files to add", none: "No media yet" },
  image: { title: "Add images", prompt: "Select images to add", none: "No images yet" },
  video: { title: "Add videos", prompt: "Select videos to add", none: "No videos yet" },
};
const tabs = [
  ["all", "All"],
  ["image", "Images"],
  ["video", "Videos"],
] as const;
const none: MediaItem[] = [];

type Kept = { at: number; place: string; chosen: string[]; active?: string; written: Record<string, string>; arriving: string[] };
/** What was chosen when it last closed without inserting. People leave a dialog without reading, so that never costs anything. */
let kept: Kept | undefined;
const keptFor = 2 * 60_000;
/** Only for the same post, and the same kind of file. */
const placeOf = (kind: string) => `${location.pathname}${location.search}|${kind}`;
const recall = (kind: string) => (kept && kept.place === placeOf(kind) && Date.now() - kept.at < keptFor ? kept : undefined);

/**
 * Chooses files for a post, or uploads new ones. The size and layout are Profound's "Add from Knowledge Bases".
 * Render it to open it. `onPick` gets the files in the order they were chosen, with alt text for this post only.
 */
export function MediaPicker({
  kind = "all",
  onPick,
  onClose,
}: {
  kind?: "all" | "image" | "video";
  onPick: (items: PickedMedia[]) => void;
  onClose: () => void;
}) {
  const all = useMedia();
  const items = (all ?? none).filter((item) => !item.deleted && !item.aside && (kind === "all" || item.kind === kind || item.upload?.status === "refused"));

  const [tab, setTab] = useState<"all" | "image" | "video">("all");
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>(() => recall(kind)?.chosen ?? []);
  /** The file whose alt text shows at the bottom. */
  const [active, setActive] = useState(() => recall(kind)?.active);
  /** Alt text written here. It goes to the post and leaves the library alone. */
  const [written, setWritten] = useState<Record<string, string>>(() => recall(kind)?.written ?? {});
  const [focused, setFocused] = useState<string>();
  const [pointed, setPointed] = useState<string>();
  const [shift, setShift] = useState(false);
  const [arriving, setArriving] = useState<string[]>(() => recall(kind)?.arriving ?? []);

  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  useFlip(grid, items.map((item) => item.id).join());

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    search.current?.focus();
    return () => element?.close();
  }, []);

  const shown = items
    .filter((item) => (tab === "all" || item.kind === tab) && matches(item, query))
    .sort((a, b) => b.at - a.at);
  // A chosen file can be deleted in another tab, so only count the ones still here.
  const picked = chosen.flatMap((one) => items.find((item) => item.id === one && !item.upload) ?? []);
  const last = picked.find((item) => item.id === active) ?? picked.at(-1);
  const current = shown.some((item) => item.id === focused) ? focused : shown[0]?.id;

  // A file uploaded from here is meant for the post, so it's chosen as soon as it lands.
  const landed = arriving.filter((one) => all?.some((item) => item.id === one && !item.upload));
  if (landed.length) {
    setArriving(arriving.filter((one) => !landed.includes(one)));
    setChosen([...chosen, ...landed.filter((one) => !chosen.includes(one))]);
    setActive(landed.at(-1));
  }

  const upload = async (list: File[]) => {
    if (!list.length) return;
    const read = await Promise.all(list.map(readFile));
    setTab("all");
    setQuery("");
    const started = add(
      read.map((file) => {
        const isVideo = file.type.startsWith("video/");
        const wrong = (kind === "image" && isVideo) || (kind === "video" && !isVideo);
        return wrong ? { ...file, refuse: kind === "image" ? "Only images can go here." : "Only videos can go here." } : file;
      }),
    );
    setArriving((before) => [...before, ...started]);
  };
  const over = useDrop(upload);

  /** Everything between the last file chosen and this one. */
  function range(to?: string) {
    const from = shown.findIndex((item) => item.id === active);
    const end = shown.findIndex((item) => item.id === to);
    if (from < 0 || end < 0) return [];
    return shown.slice(Math.min(from, end), Math.max(from, end) + 1).filter((item) => !item.upload).map((item) => item.id);
  }
  const wouldPick = shift ? range(pointed) : [];

  function pick(item: MediaItem, wide: boolean) {
    if (item.upload) return;
    const between = wide ? range(item.id) : [];
    if (between.length) {
      setChosen([...chosen, ...between.filter((one) => !chosen.includes(one))]);
      setActive(item.id);
    } else if (chosen.includes(item.id)) {
      const rest = chosen.filter((one) => one !== item.id);
      setChosen(rest);
      if (active === item.id) setActive(rest.at(-1));
    } else {
      setChosen([...chosen, item.id]);
      setActive(item.id);
    }
  }

  /** Esc, the × and a click outside. Opening it again soon brings back what was chosen. */
  function leave() {
    kept = { at: Date.now(), place: placeOf(kind), chosen, active, written, arriving };
    onClose();
  }
  /** Cancel means it. */
  function cancel() {
    kept = undefined;
    onClose();
  }

  function insert(list: MediaItem[]) {
    if (!list.length) return;
    kept = undefined;
    onPick(
      list.map((item) => {
        // The one on show has been seen, so inserting it accepts what it says.
        const seen = item.id === last?.id ? item.suggestion : undefined;
        const alt = item.decorative ? "" : (written[item.id] ?? (item.alt || seen || ""));
        return {
          id: item.id,
          kind: item.kind,
          src: item.src,
          width: item.width,
          height: item.height,
          alt,
          suggestion: alt || item.decorative || written[item.id] !== undefined ? undefined : item.suggestion,
          decorative: item.decorative,
          caption: item.caption,
          name: item.name,
          duration: item.duration,
        };
      }),
    );
    onClose();
  }

  function onGridKey(event: KeyboardEvent) {
    const tiles = [...(grid.current?.querySelectorAll<HTMLElement>("[data-tile]") ?? [])];
    const at = tiles.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    if (event.key === "Enter") {
      event.preventDefault();
      insert(picked.length ? picked : shown[at].upload ? [] : [shown[at]]);
    } else if (event.key === "ArrowUp" && tiles[at].getBoundingClientRect().top === tiles[0].getBoundingClientRect().top) {
      event.preventDefault();
      search.current?.focus();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      if (shown[at].upload) dismiss([shown[at].id]);
    } else moveInGrid(event, tiles);
  }

  const uploading = items.filter((item) => arriving.includes(item.id) && (item.upload?.status === "uploading" || item.upload?.status === "waiting")).length;
  const unchecked = picked.filter((item) => item.id !== last?.id && needsAlt(item) && !written[item.id]?.trim());
  const uploadButton = (
    <Button start={<Icon name="upload" />} data-tip={limits} onClick={() => files.current?.click()}>
      Upload
    </Button>
  );

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onKeyDown={(event) => {
        if (event.key === "Shift") setShift(true);
        // The editor behind listens for some of the same keys.
        event.stopPropagation();
      }}
      onKeyUp={(event) => event.key === "Shift" && setShift(false)}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onPointerDown={(event) => event.target === event.currentTarget && leave()}
      className={`m-auto h-[min(600px,calc(100dvh-48px))] w-[min(920px,calc(100vw-48px))] max-w-none overflow-hidden rounded-16 bg-bg-base text-text-primary shadow-ring ${s.dialog}`}
    >
      <div className="relative flex h-full flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-fill-quaternary px-5">
          <h2 id={`${id}-title`} className="text-[14px] leading-5 font-medium">
            {words[kind].title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            data-tip="Close"
            data-keys="Esc"
            onClick={leave}
            className="flex size-6 items-center justify-center rounded-8 text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
          >
            <Icon name="close" />
          </button>
        </header>

        <div className="flex h-17 shrink-0 items-center gap-2 px-5">
          {kind === "all" ? (
            <div className="flex gap-1.5">
              {tabs.map(([value, label]) => (
                <Button key={value} mode={tab === value ? "tertiary" : "ghost"} className={tab === value ? "" : "text-text-tertiary"} aria-pressed={tab === value} onClick={() => setTab(value)}>
                  {label}
                </Button>
              ))}
            </div>
          ) : (
            <span className="text-text-secondary">{words[kind].prompt}</span>
          )}
          <span role="status" className="grow pl-2 text-text-secondary tabular-nums">
            {uploading > 0 && `Uploading ${uploading} ${uploading === 1 ? "file" : "files"}`}
          </span>
          <label className="flex h-7.5 w-64.5 cursor-text items-center gap-2 rounded-8 bg-bg-secondary px-2 text-text-secondary shadow-ring">
            <Icon name="search" />
            <input
              ref={search}
              aria-label="Search media"
              value={query}
              placeholder="Search"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  grid.current?.querySelector<HTMLElement>("[data-tile][tabindex='0']")?.focus();
                }
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  setQuery("");
                }
              }}
              className="min-w-0 grow bg-transparent text-text-primary outline-none placeholder:text-text-tertiary"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-text-tertiary hover:text-text-primary">
                <Icon name="close" size={14} />
              </button>
            )}
          </label>
          {uploadButton}
        </div>

        <div className="flex min-h-0 grow flex-col overflow-y-auto border-t border-fill-quaternary p-5" onPointerLeave={() => setPointed(undefined)}>
          {!all ? null : items.length === 0 ? (
            <Empty icon="image" title={words[kind].none} body="Drop files here, or upload one.">
              {uploadButton}
            </Empty>
          ) : shown.length === 0 ? (
            <Empty icon="search" title="No files found" body={query.trim() ? `Nothing matches “${query.trim()}”.` : "Nothing of this kind yet."}>
              <Button
                onClick={() => {
                  setQuery("");
                  setTab("all");
                  search.current?.focus();
                }}
              >
                {query.trim() ? "Clear search" : "Show all"}
              </Button>
            </Empty>
          ) : (
            <ul ref={grid} aria-label="Files" onKeyDown={onGridKey} className="relative grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
              {shown.map((item) => (
                <PickTile
                  key={item.id}
                  item={item}
                  query={query}
                  order={picked.findIndex((one) => one.id === item.id) + 1}
                  numbered={picked.length > 1}
                  preview={wouldPick.includes(item.id)}
                  current={item.id === current}
                  onFocus={() => {
                    setFocused(item.id);
                    setPointed(item.id);
                  }}
                  onPoint={() => pointed !== item.id && setPointed(item.id)}
                  onPick={(wide) => pick(item, wide)}
                  // The first click of the pair chose it and the second let it go.
                  onUse={() => !item.upload && insert(picked.some((one) => one.id === item.id) ? picked : [...picked, item])}
                />
              ))}
            </ul>
          )}
        </div>

        <footer className="flex h-17 shrink-0 items-center gap-2 border-t border-fill-quaternary px-5">
          {last ? (
            <>
              <AltField
                key={last.id}
                item={last}
                value={written[last.id] ?? (last.alt || last.suggestion || "")}
                suggested={written[last.id] === undefined && !last.alt && Boolean(last.suggestion)}
                onChange={(alt) => setWritten({ ...written, [last.id]: alt })}
                onEnter={() => insert(picked)}
              />
              {unchecked.length > 0 && (
                <Button
                  mode="ghost"
                  start={<span className="size-1.5 rounded-full bg-amber-base" />}
                  onClick={() => {
                    // Moving on accepts what this one says, as inserting would.
                    const says = written[last.id] ?? (last.alt || last.suggestion);
                    if (says) setWritten({ ...written, [last.id]: says });
                    setActive(unchecked[0].id);
                  }}
                >
                  {unchecked.length} more to check
                </Button>
              )}
            </>
          ) : (
            <span className="grow" />
          )}
          <Button onClick={cancel}>Cancel</Button>
          <Button
            mode={picked.length ? "primary" : "secondary"}
            disabled={!picked.length}
            onClick={() => insert(picked)}
            end={picked.length > 0 && <kbd className="font-sans opacity-60">↵</kbd>}
          >
            {picked.length > 1 ? `Insert ${picked.length}` : "Insert"}
          </Button>
        </footer>
        {over && <DropHint className="absolute inset-0" />}
      </div>
      {/* The page's own tooltips are behind this. */}
      <Tooltips />
      <input
        ref={files}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          void upload([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
    </dialog>
  );
}

/** What this picture says in this post. The library keeps its own. */
function AltField({
  item,
  value,
  suggested,
  onChange,
  onEnter,
}: {
  item: MediaItem;
  value: string;
  suggested: boolean;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  if (item.decorative) return <span className="grow text-text-secondary">Only decoration, so it has no alt text</span>;
  return (
    <label
      title={value}
      className="mr-2 flex h-9.5 min-w-0 grow cursor-text items-center gap-2 rounded-8 bg-bg-secondary px-2.5 shadow-ring focus-within:shadow-[0_0_0_1px_var(--color-fill-tertiary)]"
    >
      <span className="flex shrink-0 items-center gap-1.5 text-text-tertiary">
        Alt text
        {(suggested || !value.trim()) && !item.suggesting && <span className="size-1.5 rounded-full bg-amber-base" />}
      </span>
      {item.suggesting ? (
        <span className={s.shimmer}>Looking at the picture</span>
      ) : (
        <input
          value={value}
          placeholder="e.g. A red tram on a busy street"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            onEnter();
          }}
          className={`min-w-0 grow truncate bg-transparent outline-none placeholder:text-text-quaternary ${suggested ? "text-text-secondary" : ""}`}
        />
      )}
    </label>
  );
}
