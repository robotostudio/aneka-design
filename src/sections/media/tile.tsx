"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { ago, dimensions, foundIn, length } from "./format";
import { Menu, type MenuItem } from "./parts";
import { dismiss, needsAlt, retry, type MediaItem } from "./store";
import s from "./media.module.css";

/** Videos play while you point at them. The whole tile counts, not just the picture. */
export const hoverPlay = {
  onPointerEnter: (event: PointerEvent<HTMLElement>) => void event.currentTarget.querySelector("video")?.play().catch(() => {}),
  onPointerLeave: (event: PointerEvent<HTMLElement>) => event.currentTarget.querySelector("video")?.pause(),
};

export const stopped = (item: MediaItem) => item.upload?.status === "failed" || item.upload?.status === "refused";

/** The picture sharpens as it uploads, so the file is its own progress. */
export function Picture({ item, small }: { item: MediaItem; small?: boolean }) {
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { upload } = item;
  const progress = upload ? ("progress" in upload ? upload.progress : 0) : 1;
  const ratio = item.width / item.height;
  // Logos and very wide or tall files show whole. Everything else fills the tile.
  const whole = ratio > 2.4 || ratio < 0.5 || /\.png$/i.test(item.name);
  const style = {
    filter: progress < 1 ? `blur(${Math.round((1 - progress) * 14)}px)` : undefined,
    opacity: loaded ? 0.35 + progress * 0.65 : 0,
  };
  const className = `size-full transition-[filter,opacity] duration-200 ease-out motion-reduce:transition-none ${whole ? (small ? "object-contain p-1" : "object-contain p-8") : "object-cover"}`;

  if (broken || !(item.thumb || (item.kind === "video" && item.src)))
    return <Icon name="image" size={small ? 16 : 20} className="text-text-tertiary" />;
  if (item.kind === "video")
    return (
      <video
        src={`${item.src}#t=0.1`}
        muted
        loop
        playsInline
        preload="metadata"
        onLoadedData={() => setLoaded(true)}
        onError={() => setBroken(true)}
        style={style}
        className={className}
      />
    );
  return (
    // Sample photos and files from this computer, so there's nothing for next/image to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(image) => {
        if (image?.complete && image.naturalWidth) setLoaded(true);
      }}
      src={item.thumb}
      alt=""
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => setBroken(true)}
      style={style}
      className={className}
    />
  );
}

/** Palermo's user-circle, filled. The same as in the posts list. */
const Person = () => (
  <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" className="shrink-0 text-text-tertiary">
    <path
      fill="currentColor"
      d="M12 2C17.5234 2 22 6.47717 22 12C22 17.5228 17.5234 22 12 22C6.47656 22 2 17.5228 2 12C2 6.47717 6.47656 2 12 2ZM12 15C9.60547 15 7.61719 16.0055 6.28516 17.5996C7.73826 19.081 9.76184 20 12 20C14.2382 20 16.2617 19.081 17.7148 17.5996C16.3828 16.0055 14.3945 15 12 15ZM12 6.75C10.2045 6.75 8.75 8.20509 8.75 10C8.75 11.7949 10.2045 13.25 12 13.25C13.7955 13.25 15.25 11.7949 15.25 10C15.25 8.20509 13.7955 6.75 12 6.75Z"
    />
  </svg>
);

/** One line under the title: what's happening, what to do, or what the file is. */
export function Meta({ item, query, by }: { item: MediaItem; query: string; /** Rows have room for who uploaded it. */ by?: boolean }) {
  const { upload } = item;
  const found = foundIn(item, query);
  if (upload?.status === "waiting") return "Waiting to upload";
  if (upload?.status === "uploading") return <span className="tabular-nums">Uploading · {Math.round(upload.progress * 100)}%</span>;
  if (upload?.status === "failed") return <span className="tabular-nums">Stopped · {Math.round(upload.progress * 100)}%</span>;
  if (upload?.status === "refused") return "Can’t upload";
  if (item.suggesting) return <span className={s.shimmer}>Writing alt text</span>;
  if (found)
    return (
      <>
        {found.before}
        <mark className="bg-transparent text-text-primary">{found.match}</mark>
        {found.after}
      </>
    );
  if (needsAlt(item))
    return (
      <span className="flex items-center gap-1.5">
        <span className="size-1.5 shrink-0 rounded-full bg-amber-base" />
        {item.suggestion ? "Check alt text" : "Add alt text"}
      </span>
    );
  const facts = [by && item.by, ago(item.at), dimensions(item)].filter(Boolean).join(" · ");
  return (
    <span className={`tabular-nums ${by ? "flex items-center gap-1.5" : ""}`}>
      {by && <Person />}
      <span className="truncate">{facts}</span>
    </span>
  );
}

function Problem({ item }: { item: MediaItem }) {
  if (item.upload?.status === "failed")
    return (
      <Button size="small" onClick={() => retry(item.id)}>
        Try again
      </Button>
    );
  return null;
}

/** The top of a tile: the picture, and anything that stopped it uploading. */
export function Cover({ item }: { item: MediaItem }) {
  return (
    <div data-picture className="relative flex aspect-video items-center justify-center overflow-hidden bg-bg-secondary">
      {item.upload?.status !== "refused" && <Picture item={item} />}
      {/* A dropped upload keeps its half-sharp picture behind the message, so you know which one it is. */}
      {item.upload && "reason" in item.upload && (
        <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-6 text-center ${item.upload.status === "failed" ? "bg-bg-base/70" : ""}`}>
          <Icon name="warning" className="text-red-base" />
          <p className="text-balance">{item.upload.reason}</p>
          <Problem item={item} />
        </div>
      )}
      {item.duration && !item.upload && (
        <span className="absolute right-2 bottom-2 rounded-4 bg-bg-base/80 px-1.5 text-[12px] leading-4.5 tabular-nums">
          {length(item.duration)}
        </span>
      )}
    </div>
  );
}

export type TileProps = {
  item: MediaItem;
  query: string;
  /** The one tile that Tab reaches. Arrow keys move between the rest. */
  current: boolean;
  leaving: boolean;
  menu: MenuItem[];
  /** Describes this one straight away. Without it, the tile only says that it needs it. */
  onDescribe?: () => void;
  onOpen: () => void;
  onFocus: () => void;
};

/** One line under the title. When something can be done about it, the line does it. */
function Line({ item, query, by, current, onDescribe }: Pick<TileProps, "item" | "query" | "current" | "onDescribe"> & { by?: boolean }) {
  if (!onDescribe || !needsAlt(item) || item.suggesting || foundIn(item, query)) return <Meta item={item} query={query} by={by} />;
  return (
    <button
      type="button"
      tabIndex={current ? 0 : -1}
      aria-label={`Describe ${item.title}`}
      onClick={onDescribe}
      className="relative z-10 -mx-1.5 flex items-center gap-1.5 rounded-6 px-1.5 text-text-secondary hover:bg-bg-quaternary hover:text-text-primary"
    >
      <span className="size-1.5 shrink-0 rounded-full bg-amber-base" />
      Describe
    </button>
  );
}

function OpenButton({ item, current, onOpen, onFocus, children }: Omit<TileProps, "query" | "leaving" | "menu" | "onDescribe"> & { children: ReactNode }) {
  return (
    <button
      type="button"
      data-tile={item.id}
      tabIndex={current ? 0 : -1}
      aria-disabled={Boolean(item.upload)}
      onFocus={onFocus}
      onClick={() => !item.upload && onOpen()}
      className="text-left font-medium outline-none after:absolute after:inset-0 after:rounded-12 focus-visible:after:outline-2 focus-visible:after:outline-text-tertiary aria-disabled:cursor-default"
    >
      {children}
    </button>
  );
}

const more = "relative flex size-7 shrink-0 items-center justify-center rounded-8 text-[#75736f] hover:bg-bg-quaternary hover:text-text-primary";

/** Out of sight until you point at the tile, reach it with the keyboard, or open the menu. Touch screens can't point, so it stays. */
const hidden =
  "pointer-fine:opacity-0 group-hover:opacity-100 group-has-focus-visible:opacity-100 group-has-[:popover-open]:opacity-100";

function Actions({ item, menu, current, quiet = false }: Pick<TileProps, "item" | "menu" | "current"> & { quiet?: boolean }) {
  if (item.upload)
    return (
      <button
        type="button"
        tabIndex={current ? 0 : -1}
        aria-label={`${stopped(item) ? "Remove" : "Cancel"} ${item.name}`}
        data-tip={stopped(item) ? "Remove" : "Cancel"}
        onClick={() => dismiss([item.id])}
        className={more}
      >
        <Icon name="close" />
      </button>
    );
  return (
    <Menu label={`Actions for ${item.title}`} items={menu} tabIndex={current ? 0 : -1} className={`${more} ${quiet ? hidden : ""}`}>
      <Icon name="ellipsis" />
    </Menu>
  );
}

export function Tile(props: TileProps) {
  const { item, query, leaving } = props;
  return (
    <li
      data-flip={item.id}
      {...hoverPlay}
      className={`group relative overflow-hidden rounded-12 shadow-ring hover:bg-bg-secondary ${leaving ? s.leaving : ""}`}
    >
      <Cover item={item} />
      <div className="flex flex-col gap-1 px-4 pt-3 pb-4">
        <div className="flex h-6 items-center justify-between gap-2">
          <OpenButton {...props}>
            <span className="line-clamp-1 break-all">{item.title}</span>
          </OpenButton>
          <Actions {...props} quiet />
        </div>
        <div className="truncate text-text-secondary">
          <Line {...props} />
        </div>
      </div>
    </li>
  );
}

/** Profound's library row: 72px, with a 44px thumbnail. */
export function Row(props: TileProps) {
  const { item, query, leaving } = props;
  return (
    <li
      data-flip={item.id}
      {...hoverPlay}
      className={`relative flex h-18 items-center gap-4 rounded-12 px-4 before:absolute before:inset-x-4 before:-top-px before:h-px before:bg-border-gray first:before:hidden hover:bg-bg-secondary hover:before:opacity-0 [li:hover+&]:before:opacity-0 ${leaving ? s.leaving : ""}`}
    >
      <div data-picture className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-bg-secondary shadow-ring">
        {stopped(item) ? <Icon name="warning" className="text-red-base" /> : <Picture item={item} small />}
      </div>
      <div className="flex min-w-0 grow flex-col gap-1">
        <div className="flex">
          <OpenButton {...props}>
            <span className="line-clamp-1 break-all">{item.title}</span>
          </OpenButton>
        </div>
        <div className="truncate text-text-secondary">
          {item.upload && "reason" in item.upload ? item.upload.reason : <Line {...props} by />}
        </div>
      </div>
      <div className="relative z-10">
        <Problem item={item} />
      </div>
      <Actions {...props} />
    </li>
  );
}
