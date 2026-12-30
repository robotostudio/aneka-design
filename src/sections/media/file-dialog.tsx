"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Tooltips } from "@/sections/write/tooltips";
import { ago, dimensions, length, linkTo, size } from "./format";
import { canSuggest, needsAlt, suggest, titleFrom, update, type MediaItem } from "./store";
import s from "./media.module.css";

const field =
  "block w-full rounded-8 bg-control-bg px-2.5 shadow-ring outline-none placeholder:text-text-quaternary focus:shadow-[0_0_0_1px_var(--color-fill-tertiary)] disabled:text-text-tertiary";

/** Starts the picture at its tile, cropped the same way, and lets it out to full size. */
function grow(picture: HTMLElement, from: DOMRect) {
  const to = picture.getBoundingClientRect();
  if (!to.width || !to.height) return;
  const scale = Math.max(from.width / to.width, from.height / to.height);
  const x = from.x + from.width / 2 - (to.x + to.width / 2);
  const y = from.y + from.height / 2 - (to.y + to.height / 2);
  const cropX = (to.width - from.width / scale) / 2;
  const cropY = (to.height - from.height / scale) / 2;
  return picture.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${cropY}px ${cropX}px)` },
      { transform: "none", clipPath: "inset(0 round 6px)" },
    ],
    { duration: 250, easing: "cubic-bezier(0.19, 1, 0.22, 1)" },
  );
}

/** Edits save as you type. This only says so, after a short pause. */
function useSaved(id: string) {
  const [state, setState] = useState<{ id: string; text: string }>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function save(change: Partial<MediaItem>) {
    update(id, change);
    setState({ id, text: "Saving" });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState({ id, text: "Saved" }), 500);
  }
  return [state?.id === id ? state.text : "", save] as const;
}

function CopyLink({ item }: { item: MediaItem }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      className="w-24"
      start={<Icon name={copied ? "check" : "link"} />}
      onClick={async () => {
        await navigator.clipboard.writeText(linkTo(item));
        setCopied(true);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
    </Button>
  );
}

function Preview({ item }: { item: MediaItem }) {
  const [broken, setBroken] = useState(false);
  if (broken || !item.src)
    return (
      <div className="flex flex-col items-center gap-3 text-text-secondary">
        <Icon name="image" size={24} />
        This browser can’t show {item.name.split(".").pop()?.toUpperCase()} files
      </div>
    );
  const className = "max-h-full max-w-full rounded-6 object-contain";
  // Sized before the file loads, so nothing jumps and the picture can grow from its tile.
  const ratio = item.width / item.height;
  const sized = item.width
    ? { aspectRatio: ratio, width: `min(100cqw, ${ratio * 100}cqh, ${item.width}px)` }
    : undefined;
  return item.kind === "video" ? (
    <video data-preview src={item.src} controls playsInline onError={() => setBroken(true)} style={sized} className={className} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-preview
      src={item.src}
      alt={item.alt}
      onError={() => setBroken(true)}
      // The tile's picture is already here, so it fills in while the large one loads.
      style={{ ...sized, background: item.thumb && !/\.png$/i.test(item.name) ? `url("${item.thumb}") center / cover` : undefined }}
      className={className}
    />
  );
}

function AltText({ item, save, onAccept, next }: { item: MediaItem; save: (change: Partial<MediaItem>) => void; onAccept: () => void; next: boolean }) {
  const id = useId();
  const suggested = !item.alt && !item.decorative ? item.suggestion : undefined;
  let hint: ReactNode = "New posts start with this. Each can change it.";
  if (item.decorative) hint = "Screen readers skip it.";
  else if (item.suggesting) hint = "";
  else if (suggested) hint = "Suggested. Not used until you accept it.";
  else if (!item.alt) hint = "Describes it for people who can’t see it.";

  return (
    <div>
      <div className="flex h-6 items-center justify-between">
        <label htmlFor={id} className="flex items-center gap-1.5 font-medium">
          Alt text
          {needsAlt(item) && !item.suggesting && <span className="size-1.5 rounded-full bg-amber-base" />}
        </label>
        <label className="flex items-center gap-1.5 text-text-secondary">
          <input
            type="checkbox"
            checked={item.decorative}
            onChange={(event) => save({ decorative: event.target.checked })}
            className={s.checkbox}
          />
          Only decoration
        </label>
      </div>
      {/* The actions sit inside the field, so accepting one doesn't move anything below. */}
      <div className="relative mt-1 rounded-8 bg-control-bg shadow-ring focus-within:shadow-[0_0_0_1px_var(--color-fill-tertiary)]">
        <textarea
          id={id}
          data-alt
          rows={4}
          value={item.decorative ? "" : item.alt || suggested || ""}
          disabled={item.decorative || item.suggesting}
          placeholder={item.suggesting || item.decorative ? "" : "e.g. A red tram on a busy street"}
          aria-describedby={`${id}-hint`}
          onChange={(event) => save({ alt: event.target.value, suggestion: undefined })}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            onAccept();
          }}
          className={`block w-full resize-none bg-transparent px-2.5 pt-2 outline-none placeholder:text-text-quaternary ${suggested ? "text-text-secondary" : ""}`}
        />
        {item.suggesting && <span className={`absolute top-2 left-2.5 ${s.shimmer}`}>Looking at the picture</span>}
        <div className="flex h-10 items-center gap-1 px-1.5">
          {suggested ? (
            <>
              <Button mode="primary" onClick={onAccept} end={<kbd className="font-sans opacity-60">↵</kbd>}>
                {next ? "Use and go to next" : "Use this"}
              </Button>
              <Button mode="ghost" onClick={() => save({ suggestion: undefined })}>
                Clear
              </Button>
            </>
          ) : next && !needsAlt(item) ? (
            <Button mode="primary" onClick={onAccept} end={<kbd className="font-sans opacity-60">↵</kbd>}>
              Next
            </Button>
          ) : (
            !item.alt &&
            !item.decorative &&
            !item.suggesting &&
            canSuggest(item) && <Button mode="tertiary" onClick={() => suggest(item.id)}>Suggest alt text</Button>
          )}
        </div>
      </div>
      <p id={`${id}-hint`} className="mt-2 min-h-4 text-[12px] leading-4 text-text-secondary">
        {hint}
      </p>
    </div>
  );
}

/**
 * One file, with the picture beside its words. The library behind doesn't move.
 * `ids` is the order to step through. With `checking`, accepting alt text goes to the next file that needs it.
 */
export function FileDialog({
  item,
  items,
  ids,
  checking,
  from,
  onGo,
  onClose,
  onDelete,
}: {
  item: MediaItem;
  items: MediaItem[];
  ids: string[];
  checking: boolean;
  /** Where the picture was in the library. It grows from there. */
  from?: DOMRect;
  onGo: (id: string) => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [saved, save] = useSaved(item.id);
  const [closing, setClosing] = useState(false);
  const at = ids.indexOf(item.id);
  const waiting = (one: string) => items.some((other) => other.id === one && needsAlt(other));
  // Carries on from here, then back round to any that were skipped.
  const nextToCheck = checking ? [...ids.slice(at + 1), ...ids.slice(0, at)].find(waiting) : undefined;
  const left = checking ? ids.filter(waiting).length : 0;

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const picture = dialog?.querySelector<HTMLElement>("[data-preview]");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const growing = picture && from && !still ? grow(picture, from) : undefined;
    return () => {
      growing?.cancel();
      dialog?.close();
    };
    // Only on opening. Stepping between files swaps in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function leave() {
    setClosing(true);
    setTimeout(onClose, 150);
  }

  // Each file starts in the field that needs something, or on the dialog so the arrow keys work.
  useEffect(() => {
    const alt = ref.current?.querySelector<HTMLTextAreaElement>("[data-alt]");
    if (checking && alt && !alt.disabled) {
      alt.focus();
      alt.setSelectionRange(alt.value.length, alt.value.length);
    } else ref.current?.focus();
  }, [item.id, checking]);

  function accept() {
    if (!item.alt.trim() && item.suggestion) save({ alt: item.suggestion, suggestion: undefined });
    else if (needsAlt(item)) return;
    if (nextToCheck) onGo(nextToCheck);
    else if (checking) leave();
    else ref.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement || event.target instanceof HTMLVideoElement) return;
    const to = { ArrowLeft: ids[at - 1], ArrowRight: ids[at + 1] }[event.key];
    if (to) {
      event.preventDefault();
      onGo(to);
    }
    // The button prints ↵, so it works from the dialog as well as the field.
    if (event.key === "Enter" && event.target === event.currentTarget && needsAlt(item) && item.suggestion) {
      event.preventDefault();
      accept();
    }
    if (event.key === "Delete" || event.key === "Backspace") onDelete();
  }

  const step = "flex size-7 items-center justify-center rounded-8 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:pointer-events-none disabled:text-text-quaternary";
  const facts = [
    item.name.split(".").pop()?.toUpperCase(),
    item.duration && length(item.duration),
    dimensions(item),
    size(item.size),
  ];

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onPointerDown={(event) => event.target === event.currentTarget && leave()}
      // Nothing is clipped, so the picture can travel in from its tile.
      className={`m-auto h-[min(680px,calc(100dvh-48px))] w-[min(1080px,calc(100vw-48px))] max-w-none overflow-visible rounded-16 bg-transparent text-text-primary outline-none ${s.file} ${closing ? s.closing : ""}`}
    >
      <h2 id={`${id}-title`} className="sr-only">
        {item.title}
      </h2>
      <div aria-hidden className={`absolute inset-0 rounded-16 bg-bg-base shadow-ring ${s.fade}`} />
      <div className="relative flex h-full">
        <div className="relative z-10 flex min-w-0 grow flex-col">
          <div key={item.id} className="flex min-h-0 grow p-6 pb-2">
            <div className="@container-size flex grow items-center justify-center">
              <Preview item={item} />
            </div>
          </div>
          <div className="flex h-12 shrink-0 items-center justify-center gap-2 text-text-secondary">
            <button type="button" aria-label="Previous file" data-tip="Previous" data-keys="←" disabled={at <= 0} onClick={() => onGo(ids[at - 1])} className={step}>
              <Icon name="chevron-left" />
            </button>
            <span className="min-w-20 text-center tabular-nums">{checking ? `${left} left to check` : `${at + 1} of ${ids.length}`}</span>
            <button type="button" aria-label="Next file" data-tip="Next" data-keys="→" disabled={at >= ids.length - 1} onClick={() => onGo(ids[at + 1])} className={step}>
              <Icon name="chevron-right" />
            </button>
          </div>
        </div>
        <div className={`flex w-80 shrink-0 flex-col overflow-hidden rounded-r-16 border-l border-fill-quaternary bg-bg-primary ${s.fade}`}>
          <div className="flex h-12 shrink-0 items-center gap-1 pr-3 pl-2">
            {/* The title is its own field, so there's no second copy of it below. */}
            <input
              aria-label="Title"
              value={item.title}
              onChange={(event) => save({ title: event.target.value })}
              onBlur={() => !item.title.trim() && save({ title: titleFrom(item.name) })}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              className="h-7 min-w-0 grow truncate rounded-8 bg-transparent px-2 text-[14px] leading-5 font-medium outline-none hover:bg-bg-secondary focus:bg-control-bg focus:shadow-ring"
            />
            <button type="button" aria-label="Move to Trash" data-tip="Move to Trash" data-keys="⌫" onClick={onDelete} className={`mr-1 ${step}`}>
              <Icon name="trash" />
            </button>
            <button type="button" aria-label="Close" data-tip="Close" data-keys="Esc" onClick={leave} className={step}>
              <Icon name="close" />
            </button>
          </div>
          <div className="flex min-h-0 grow flex-col gap-5 overflow-y-auto px-4 pt-1 pb-4">
            <AltText key={item.id} item={item} save={save} onAccept={accept} next={Boolean(nextToCheck)} />
            <div>
              <label htmlFor={`${id}-caption`} className="flex h-6 items-center font-medium">
                Caption
              </label>
              <textarea
                id={`${id}-caption`}
                rows={2}
                value={item.caption}
                placeholder="Shown under it in a post"
                onChange={(event) => save({ caption: event.target.value })}
                className={`mt-1 resize-none py-2 ${field}`}
              />
            </div>
          </div>
          {/* No main button here, because everything saves by itself. Trash is a small icon at the top, not where one would be. */}
          <footer className="flex shrink-0 items-end justify-between gap-3 border-t border-fill-quaternary p-4">
            <div className="flex min-w-0 flex-col gap-1 text-[12px] leading-4 text-text-secondary">
              <span className="truncate">{item.name}</span>
              <span className="tabular-nums">{facts.filter(Boolean).join(" · ")}</span>
              <span role="status">{saved || `${item.by} · ${ago(item.at)}`}</span>
            </div>
            <CopyLink item={item} />
          </footer>
        </div>
      </div>
      {/* The page's own tooltips are behind this. */}
      <Tooltips />
    </dialog>
  );
}
