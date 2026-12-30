"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { ago, foundInUrl, linkTo, nameOf, statusName } from "./format";
import { Checkbox, Menu, type MenuItem } from "./menu";
import type { Making, Post } from "./store";
import a from "./ask/ask-bar.module.css";
import s from "./posts.module.css";

export type RowProps = {
  post: Post;
  query: string;
  /** The one row that Tab reaches. Arrow keys move between the rest. */
  current: boolean;
  leaving: boolean;
  /** The Ask bar is writing it, or has just finished. */
  making?: Making;
  selected: boolean;
  /** A shift-click would select this one too. */
  preview: boolean;
  /** Selected neighbours, so a run of rows reads as one block. */
  above: boolean;
  below: boolean;
  /** Something is selected, so every checkbox shows. */
  selecting: boolean;
  renaming: boolean;
  menu: MenuItem[][];
  onFocus: () => void;
  /** Opened in this tab, so the list can be found again on the way back. */
  onOpen: () => void;
  onHover: () => void;
  onSelect: (event: MouseEvent) => void;
  onStar: () => void;
  onRename: (title?: string) => void;
};

/** Green is only ever "live". Everything else on a row is grey, so it's the one thing that stands out. Write's header uses it too. */
export function StatusMark({ post, making, className = "" }: { post: Post; making?: Making; className?: string }) {
  const live = post.status === "published";
  const arriving = making?.kind === "publish" && making.stage === "landed";
  if (making?.stage === "publishing")
    return (
      <span className={`flex shrink-0 items-center gap-1.5 text-text-secondary ${className}`}>
        <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" fill="none" className="shrink-0" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx={12} cy={12} r={9} strokeDasharray="3 4" opacity={0.4} />
          <circle cx={12} cy={12} r={9} pathLength={1} strokeDasharray={1} transform="rotate(-90 12 12)" className={s.ring} />
        </svg>
        Publishing
      </span>
    );
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-text-secondary ${className}`}>
      {live ? (
        // Palermo's filled check-circle, with a bigger tick. Theirs can't be made out at this size.
        <svg aria-hidden width={16} height={16} viewBox="0 0 16 16" fill="none" className="shrink-0">
          <circle cx={8} cy={8} r={6.75} className={`fill-green-base ${arriving ? s.fill : ""}`} />
          <path d="M4.8 8.25L7.05 10.5L11.2 5.7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} className={`stroke-text-inverse ${arriving ? s.tick : ""}`} />
        </svg>
      ) : (
        // Palermo's circle-dashed.
        <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <circle cx={12} cy={12} r={9} stroke="currentColor" strokeWidth={2} strokeDasharray="3 4" strokeLinecap="round" />
        </svg>
      )}
      {statusName[post.status]}
    </span>
  );
}

/** Falls back to `children` with no picture, or one that won't load. */
function Picture({ src, develop, children }: { src?: string; develop?: boolean; children: ReactNode }) {
  const [state, setState] = useState<"waiting" | "loaded" | "broken">("waiting");
  if (!src || state === "broken") return children;
  return (
    // Sample photos, so there's nothing for next/image to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(image) => {
        if (image?.complete && image.naturalWidth) setState("loaded");
      }}
      src={src}
      alt=""
      draggable={false}
      loading="lazy"
      onLoad={() => setState("loaded")}
      onError={() => setState("broken")}
      className={`size-full object-cover transition-opacity duration-150 motion-reduce:transition-none ${state === "loaded" ? (develop ? s.develop : "") : "opacity-0"}`}
    />
  );
}

const Cover = ({ post, making }: Pick<RowProps, "post" | "making">) => (
  <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-bg-primary shadow-ring">
    <Picture src={post.cover} develop={making?.kind === "draft"}>
      <Icon name="content" className="text-text-tertiary" />
    </Picture>
  </span>
);

/** Palermo's user-circle, filled. Marks the name as the author. */
function Person() {
  return (
    <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" className="mr-0.5 shrink-0 text-text-tertiary">
      <path
        fill="currentColor"
        d="M12 2C17.5234 2 22 6.47717 22 12C22 17.5228 17.5234 22 12 22C6.47656 22 2 17.5228 2 12C2 6.47717 6.47656 2 12 2ZM12 15C9.60547 15 7.61719 16.0055 6.28516 17.5996C7.73826 19.081 9.76184 20 12 20C14.2382 20 16.2617 19.081 17.7148 17.5996C16.3828 16.0055 14.3945 15 12 15ZM12 6.75C10.2045 6.75 8.75 8.20509 8.75 10C8.75 11.7949 10.2045 13.25 12 13.25C13.7955 13.25 15.25 11.7949 15.25 10C15.25 8.20509 13.7955 6.75 12 6.75Z"
      />
    </svg>
  );
}

function Rename({ post, onRename }: Pick<RowProps, "post" | "onRename">) {
  const [title, setTitle] = useState(post.title);
  // Closing the field also blurs it, so only the first answer counts.
  const done = useRef(false);
  function finish(next?: string) {
    if (done.current) return;
    done.current = true;
    onRename(next);
  }
  function onKeyDown(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === "Enter" && !event.nativeEvent.isComposing) finish(title.trim());
    if (event.key === "Escape") finish();
  }
  return (
    <input
      autoFocus
      aria-label="Title"
      value={title}
      placeholder="Untitled post"
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setTitle(event.target.value)}
      onBlur={() => finish(title.trim())}
      onKeyDown={onKeyDown}
      // The same text in the same place, so only the ring says it can be edited.
      className="relative z-10 -mx-1.5 h-6 min-w-0 grow rounded-6 bg-control-bg px-1.5 font-medium shadow-ring outline-none placeholder:text-text-tertiary focus:shadow-[0_0_0_1px_var(--color-fill-tertiary)]"
    />
  );
}

function Title({ ring, ...props }: RowProps & { ring: string }) {
  const { post, current, renaming, making, onFocus, onOpen } = props;
  if (renaming) return <Rename {...props} />;
  return (
    <Link
      href={linkTo(post)}
      prefetch={false}
      data-post={post.id}
      tabIndex={current ? 0 : -1}
      title={post.title.length > 70 ? post.title : undefined}
      onFocus={onFocus}
      onClick={(event) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) && onOpen()}
      className={`min-w-0 truncate font-medium outline-none after:absolute after:inset-0 ${ring} focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-text-tertiary ${post.title ? "" : "text-text-secondary"}`}
    >
      {making?.stage === "writing"
        ? nameOf(post)
            .split(/(?<= )/)
            .map((word, index) => (
              <span key={index} className={s.word} style={{ animationDelay: `${450 + index * 170}ms` }}>
                {word}
              </span>
            ))
        : nameOf(post)}
    </Link>
  );
}

function Select({ post, selected, selecting, current, onSelect, onPicture, className = "" }: RowProps & { onPicture?: boolean; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label={`Select ${nameOf(post)}`}
      tabIndex={current ? 0 : -1}
      onClick={onSelect}
      className={`z-10 flex items-center justify-center rounded-6 ${selecting ? "" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"} ${className}`}
    >
      {onPicture ? (
        <span className="flex size-4 items-center justify-center rounded-[5px] bg-bg-primary">
          <Checkbox checked={selected} />
        </span>
      ) : (
        <Checkbox checked={selected} />
      )}
    </button>
  );
}

const action = "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-8 text-[#75736f] hover:bg-bg-quaternary hover:text-text-primary aria-expanded:bg-bg-quaternary aria-expanded:text-text-primary";

function Star({ post, current, onStar }: RowProps) {
  return (
    <button
      type="button"
      aria-label={`${post.starred ? "Remove" : "Add"} ${nameOf(post)} ${post.starred ? "from" : "to"} favorites`}
      data-tip={post.starred ? "Remove from favorites" : "Add to favorites"}
      tabIndex={current ? 0 : -1}
      onClick={onStar}
      className={`${action} ${post.starred ? "" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"}`}
    >
      <Icon name="star" fill={post.starred} className={post.starred ? "text-amber-base" : ""} />
    </button>
  );
}

function More({ post, current, menu }: RowProps) {
  return (
    <Menu label={`Actions for ${nameOf(post)}`} groups={menu} tabIndex={current ? 0 : -1} className={`${action} opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100`}>
      <Icon name="ellipsis" />
    </Menu>
  );
}

function look({ selected, preview, above, below, making }: RowProps, radius: string) {
  if (selected || preview) return `${selected ? "bg-control-bg" : "bg-bg-secondary"} ${above ? "rounded-t-none" : ""} ${below ? "rounded-b-none" : ""} ${radius}`;
  if (making) return `${making.stage === "landed" ? s.landed : "bg-bg-secondary"} ${radius}`;
  return `hover:bg-bg-secondary has-[[aria-expanded=true]]:bg-bg-secondary ${radius}`;
}

/** Where the author and time go, until it has them. */
const Writing = () => <span className={`w-fit ${a.shimmer}`}>Writing…</span>;

/** Profound's library row: 72px, a 44px thumbnail, and one quiet line under the title. No lines between rows: the user found it noisy. */
export function LibraryRow(props: RowProps) {
  const { post, query, leaving, making, onHover } = props;
  const url = foundInUrl(post, query);
  return (
    <li
      data-flip={post.id}
      onPointerEnter={onHover}
      className={`group relative -ml-6 scroll-mt-34 scroll-mb-20 pl-6 ${leaving ? s.leaving : ""}`}
    >
      <Select {...props} className="absolute inset-y-0 left-0 w-6" />
      <div
        data-row
        className={`relative flex h-18 items-center gap-4 px-4 ${look(props, "rounded-12")}`}
      >
        <Cover post={post} making={making} />
        <div className="flex min-w-0 grow flex-col gap-1">
          <div className="flex min-w-0">
            <Title {...props} ring="after:rounded-12" />
          </div>
          {making?.stage === "writing" ? (
            <Writing />
          ) : (
          <div className={`flex min-w-0 items-center gap-1 text-text-secondary ${making?.kind === "draft" ? s.arrive : ""}`}>
            <Person />
            <span className="shrink-0">{post.by}</span>
            <span>·</span>
            <span title="Last edited" className="shrink-0 tabular-nums">
              {ago(post.at)}
            </span>
            {post.edited && (
              <>
                <span>·</span>
                <span className="shrink-0">Unpublished edits</span>
              </>
            )}
            {url && (
              <>
                <span>·</span>
                <span className="truncate">
                  {url.before}
                  <mark className="bg-transparent text-text-primary">{url.match}</mark>
                  {url.after}
                </span>
              </>
            )}
          </div>
          )}
        </div>
        <StatusMark post={post} making={making} className="w-24" />
        <div className="flex gap-0.5">
          <Star {...props} />
          <More {...props} />
        </div>
      </div>
    </li>
  );
}

/** The samples' small covers, asked for at a card's size. */
const large = (cover?: string) => cover?.replace(/\/132\/132$/, "/640/360");

/** Profound's card: a 16:9 picture, then two lines. Theirs shows who can see a file in the corner. Ours shows status. */
export function Card(props: RowProps) {
  const { post, query, leaving, selected, preview, making, onHover } = props;
  const url = foundInUrl(post, query);
  return (
    <li
      data-flip={post.id}
      onPointerEnter={onHover}
      className={`group relative flex scroll-mt-34 scroll-mb-20 flex-col rounded-12 ${selected ? "bg-control-bg shadow-[0_0_0_1.5px_var(--color-text-tertiary)]" : `shadow-ring hover:bg-bg-secondary has-[[aria-expanded=true]]:bg-bg-secondary ${making?.stage === "landed" ? s.landed : preview || making ? "bg-bg-secondary" : ""}`} ${leaving ? s.leaving : ""}`}
    >
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-t-12">
        <Picture src={large(post.cover)} develop={making?.kind === "draft"}>
          <span className="flex size-14 items-center justify-center rounded-full bg-bg-secondary text-text-tertiary group-hover:bg-bg-tertiary">
            <Icon name="content" size={24} />
          </span>
        </Picture>
      </div>
      <Select {...props} onPicture className="absolute top-0 left-0 size-10" />
      <div className="flex flex-col gap-1.5 px-4 pt-3 pb-4">
        <div className="flex h-6 items-center gap-2">
          <div className="flex min-w-0 grow">
            <Title {...props} ring="after:rounded-12" />
          </div>
          {/* Like theirs, a card has no star to point at. It's in the menu, and shows once it's on. */}
          <div className="-mr-1.5 flex">
            {post.starred && <Star {...props} />}
            <More {...props} />
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-text-secondary">
          {making?.stage === "writing" ? (
            <span className="flex grow">
              <Writing />
            </span>
          ) : url ? (
            <span className="min-w-0 grow truncate">
              {url.before}
              <mark className="bg-transparent text-text-primary">{url.match}</mark>
              {url.after}
            </span>
          ) : post.edited ? (
            // There's room for one thing here, and this matters more than who and when.
            <span className="min-w-0 grow truncate">Unpublished edits</span>
          ) : (
              <span className="flex min-w-0 grow items-center gap-1">
                <Person />
                <span className="truncate">{post.by}</span>
                <span>·</span>
                <span title={`Edited ${ago(post.at)}`} className="shrink-0 tabular-nums">
                  {ago(post.at).replace(/^just | ago$/, "")}
                </span>
              </span>
          )}
          <StatusMark post={post} making={making} />
        </div>
      </div>
    </li>
  );
}

export const columns = "grid grid-cols-[13px_minmax(200px,1fr)_104px_132px_132px_96px_60px] items-center gap-3 px-4";

/** Profound's single-line row: 42px, checkbox always there, columns to scan down. */
export function CompactRow(props: RowProps) {
  const { post, query, leaving, making, onHover } = props;
  const url = foundInUrl(post, query);
  return (
    <li
      data-flip={post.id}
      data-row
      onPointerEnter={onHover}
      className={`group relative h-[42px] scroll-mt-46 scroll-mb-20 border-t border-fill-quaternary first:border-t-0 ${columns} ${look(props, "rounded-none")} ${leaving ? s.leaving : ""}`}
    >
      <Select {...props} selecting className="relative -m-2 size-[29px]" />
      <div className="flex min-w-0 items-center gap-2">
        <Title {...props} ring="after:rounded-4" />
        {post.edited && <span className="shrink-0 text-text-secondary">Unpublished edits</span>}
        {url && (
          <span className="max-w-60 shrink-0 truncate text-text-secondary">
            {url.before}
            <mark className="bg-transparent text-text-primary">{url.match}</mark>
            {url.after}
          </span>
        )}
      </div>
      <StatusMark post={post} making={making} />
      <span className="truncate text-text-secondary">{post.category ?? "–"}</span>
      <span className="truncate text-text-secondary">{post.by}</span>
      {making?.stage === "writing" ? <Writing /> : <span className="truncate text-text-secondary tabular-nums">{ago(post.at)}</span>}
      <div className="-mr-2 flex justify-end gap-0.5">
        <Star {...props} />
        <More {...props} />
      </div>
    </li>
  );
}
