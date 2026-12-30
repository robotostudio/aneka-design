"use client";

import { Icon } from "@/components/icon";
import { dismiss, type MediaItem } from "./store";
import { Cover, hoverPlay, Meta, stopped } from "./tile";
import s from "./media.module.css";

/** A library tile that you choose instead of open. The number is the order it goes into the post. */
export function PickTile({
  item,
  query,
  order,
  numbered,
  preview,
  current,
  onFocus,
  onPoint,
  onPick,
  onUse,
}: {
  item: MediaItem;
  query: string;
  /** Its place in the selection, from 1. Zero when it isn't chosen. */
  order: number;
  numbered: boolean;
  /** Shift is held, and clicking now would choose this one too. */
  preview: boolean;
  current: boolean;
  onFocus: () => void;
  onPoint: () => void;
  onPick: (range: boolean) => void;
  onUse: () => void;
}) {
  const chosen = order > 0;
  return (
    <li
      data-flip={item.id}
      {...hoverPlay}
      onPointerMove={onPoint}
      className="group relative overflow-hidden rounded-12 shadow-ring hover:bg-bg-secondary"
    >
      <Cover item={item} />
      <div className="px-3 pt-2.5 pb-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={chosen}
          aria-disabled={Boolean(item.upload)}
          data-tile={item.id}
          tabIndex={current ? 0 : -1}
          onFocus={onFocus}
          onClick={(event) => onPick(event.shiftKey)}
          onDoubleClick={onUse}
          // Keeps a shift-click from selecting text.
          onMouseDown={(event) => event.shiftKey && event.preventDefault()}
          className={`block w-full text-left font-medium outline-none after:absolute after:inset-0 after:rounded-12 focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-text-tertiary)] ${chosen ? "after:bg-blue-base/8 after:shadow-[inset_0_0_0_2px_var(--color-blue-base)]!" : preview ? "after:bg-blue-base/8" : ""}`}
        >
          <span className="line-clamp-1 break-all">{item.title}</span>
        </button>
        <div className="mt-0.5 truncate text-[12px] leading-4 text-text-secondary">
          <Meta item={item} query={query} />
        </div>
      </div>
      {item.upload && (
        <button
          type="button"
          tabIndex={current ? 0 : -1}
          aria-label={`${stopped(item) ? "Remove" : "Cancel"} ${item.name}`}
          data-tip={stopped(item) ? "Remove" : "Cancel"}
          onClick={() => dismiss([item.id])}
          className="absolute top-2 right-2 z-10 flex size-6 items-center justify-center rounded-6 bg-bg-base/80 text-text-secondary hover:text-text-primary"
        >
          <Icon name="close" />
        </button>
      )}
      {!item.upload && (
        <span
          aria-hidden
          className={`pointer-events-none absolute top-2 left-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-6 px-1 text-[12px] leading-4 font-medium tabular-nums ${chosen ? "bg-control-primary text-text-inverse" : `bg-bg-base/80 shadow-ring ${preview ? "" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}`}
        >
          {chosen && (numbered ? order : <span className={s.tick} />)}
        </span>
      )}
    </li>
  );
}
