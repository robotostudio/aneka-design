"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Icon, type IconName } from "@/components/icon";
import { useFlip } from "@/sections/media/use-flip";
import { AskBar } from "./ask/ask-bar";
import { linkTo, named, select, writeHref } from "./format";
import { LabControls } from "./lab-controls";
import { Checkbox, type MenuItem } from "./menu";
import { Card, columns, CompactRow, LibraryRow } from "./row";
import { bringBack, cameFrom, duplicate, everything, leaveAt, moveToTrash, setMaking, setMode, show, update, useLayout, useMaking, useMode, usePosts, useView, type Post, type View } from "./store";
import { Filters, OneRow, Search, StatusTabs } from "./toolbar";
import { Typewriter } from "./typewriter";
import { useRetract } from "./use-retract";
import s from "./posts.module.css";

const none: Post[] = [];
/** Rows are added as you scroll, so a big workspace opens as fast as a small one. */
const page = 50;

function NewPost() {
  return (
    <Link href={writeHref} className="flex h-7 shrink-0 items-center gap-1.5 rounded-8 bg-control-primary px-2 font-medium text-text-inverse hover:opacity-90">
      <Icon name="plus" />
      New post
    </Link>
  );
}

function Empty({ icon, title, body, children }: { icon: IconName; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex grow flex-col items-center justify-center pt-12 pb-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-bg-secondary text-text-secondary">
        <Icon name={icon} size={24} />
      </span>
      <h2 className="mt-4 text-[18px] leading-6 font-semibold tracking-[-0.25px]">{title}</h2>
      <p className="mt-1 max-w-80 text-balance text-text-secondary">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/** Four across on a laptop, as on Profound. */
const cards = "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4";
const bar = "h-3 rounded-4 bg-fill-quaternary";

/** Real heights, so nothing moves when the posts arrive. */
function Skeleton({ look }: { look: "card" | "library" | "compact" }) {
  if (look === "card")
    return (
      <div aria-label="Loading posts" className={`${cards} ${s.skeleton}`}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-12 shadow-ring">
            <div className="aspect-video bg-fill-quaternary" />
            <div className="flex h-19 flex-col justify-center gap-4 px-4">
              <span className={bar} style={{ width: `${[62, 44, 70, 52][index % 4]}%` }} />
              <span className={`${bar} w-24`} />
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div aria-label="Loading posts" className={s.skeleton}>
      {Array.from({ length: 8 }, (_, index) =>
        look === "compact" ? (
          <div key={index} className={`h-[42px] border-t border-fill-quaternary first:border-t-0 ${columns}`}>
            <span className="size-[13px] rounded-4 bg-fill-quaternary" />
            <span className={bar} style={{ width: `${[62, 44, 70, 52][index % 4]}%` }} />
            <span className={`${bar} w-16`} />
            <span className={`${bar} w-20`} />
            <span className={`${bar} w-20`} />
            <span className={`${bar} w-12`} />
          </div>
        ) : (
          <div key={index} className="flex h-18 items-center gap-4 px-4">
            <span className="size-11 rounded-[10px] bg-fill-quaternary" />
            <div className="flex grow flex-col gap-2.5">
              <span className={bar} style={{ width: [280, 200, 320, 240][index % 4] }} />
              <span className={`${bar} w-36`} />
            </div>
          </div>
        ),
      )}
    </div>
  );
}

/** Why nothing is showing, after Kevin Dukkon's rules: say what's missing, name what hides it, and offer one way out. */
function describe(all: Post[], view: View): { icon: IconName; title: string; body: string; action?: [string, Partial<View>] } {
  const query = view.query.trim();
  const reset = { ...everything, sort: view.sort };
  const hiding = [
    view.pill === "mine" && "My posts",
    view.pill === "starred" && "Favorites",
    view.category.length > 0 && `Category: ${view.category.join(", ")}`,
    view.by.length > 0 && `Written by: ${view.by.join(", ")}`,
  ].filter(Boolean);
  if (query) {
    const elsewhere = select(all, { ...reset, query }).length;
    const title = `No results for “${query}”`;
    if (elsewhere) return { icon: "search", title, body: `${elsewhere} ${elsewhere === 1 ? "post matches" : "posts match"} outside these filters.`, action: ["Search all posts", { ...reset, query }] };
    return { icon: "search", title, body: "Nothing matches in titles or URLs.", action: ["Clear search", { query: "" }] };
  }
  const here = select(all, { ...reset, tab: view.tab }).length;
  if (!hiding.length || !here)
    return view.tab === "published"
      ? { icon: "check-circle", title: "No published posts yet", body: "Posts show up here once they go live." }
      : { icon: "content", title: "No drafts", body: "New posts stay here until you publish them." };
  if (hiding.length === 1 && view.pill === "starred" && !select(all, { ...reset, pill: "starred" }).length)
    return { icon: "star", title: "No favorites yet", body: "Star a post and it shows up here." };
  return { icon: "search", title: "No posts match", body: `${here} ${here === 1 ? "post is" : "posts are"} hidden by ${hiding.join(" and ")}.`, action: ["Clear filters", { ...reset, tab: view.tab }] };
}

export function PostsScreen({
  rows,
  oneRow = false,
  lab = false,
  ask = "suggest",
  empty = "typewriter",
}: {
  rows: "library" | "compact";
  oneRow?: boolean;
  /** Adds "Try states", which isn't part of the design. */
  lab?: boolean;
  /** The Ask bar as Profound has it, or with suggestions after Cosmos. */
  ask?: "profound" | "suggest";
  /** What a workspace with no posts shows. */
  empty?: "plain" | "typewriter" | "minimal";
}) {
  const compact = rows === "compact";
  const all = usePosts();
  const view = useView();
  const mode = useMode();
  const grid = useLayout() === "grid";
  const router = useRouter();
  const posts = (all ?? none).filter((post) => !post.trashed);
  const making = useMaking();
  let shown = select(all ?? none, view);
  // A draft you publish from Drafts stays long enough to see it go live.
  const changed = making?.was && posts.find((post) => post.id === making.id);
  if (changed && !shown.includes(changed) && select([making.was!], view).length)
    shown = select([...(all ?? none).filter((post) => post !== changed), making.was!], view).map((post) => (post === making.was ? changed : post));

  const list = useRef<HTMLUListElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const shape = JSON.stringify(view);
  const [length, setLength] = useState(() => ({ shape, count: cameFrom()?.count ?? page }));
  const count = length.shape === shape ? length.count : page;
  const visible = shown.slice(0, count);

  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  /** Under the pointer. It only becomes state with Shift held, so moving over the list doesn't redraw it. */
  const under = useRef<string>(undefined);
  const [shift, setShift] = useState(false);
  const [focused, setFocused] = useState<string>();
  const [renaming, setRenaming] = useState<string>();
  const [leaving, setLeaving] = useState<string[]>([]);
  const [toast, setToast] = useState<{ text: string; undo?: () => void }>();
  const [held, setHeld] = useState(false);

  const shiftPage = useRetract(header, !oneRow, shape + grid);
  useFlip(list, posts.map((post) => post.id + post.at).join() + (making?.stage === "leaving"));

  // A draft that lands above what you're reading, or is taken back from there, doesn't move it.
  const above = useRef(0);
  const { id: made, stage } = making ?? {};
  useLayoutEffect(() => {
    const hold = (by: number) => {
      for (const one of list.current?.children ?? []) for (const move of one.getAnimations()) move.cancel();
      shiftPage(by);
    };
    const row = made && !grid ? list.current?.querySelector<HTMLElement>(`[data-flip="${made}"]`) : undefined;
    const height = row && row.getBoundingClientRect().bottom < 100 ? row.offsetHeight : 0;
    if (stage === "writing" && height) hold(height);
    if (!stage && above.current) hold(-above.current);
    above.current = stage === "leaving" ? height : 0;
    // Only when it changes stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [made, stage]);

  /** Finds a post the Ask bar made, wherever the list is, and lights it for a moment. */
  function reveal(id: string) {
    if (!visible.some((post) => post.id === id)) show(everything);
    requestAnimationFrame(() => {
      const row = list.current?.querySelector(`[data-flip="${id}"]`);
      row?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      setMaking({ id, stage: "landed", kind: "show" });
    });
  }

  // Only what you can see stays selected, so an action never reaches a hidden post.
  const chosen = selected.filter((id) => shown.some((post) => post.id === id));
  const current = visible.some((post) => post.id === focused) ? focused : visible[0]?.id;

  const between = (from?: string, to?: string) => {
    const a = shown.findIndex((post) => post.id === from);
    const b = shown.findIndex((post) => post.id === to);
    return a < 0 || b < 0 ? [] : shown.slice(Math.min(a, b), Math.max(a, b) + 1).map((post) => post.id);
  };
  const preview = shift && chosen.length ? between(anchor, hovered) : [];

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      setShift(event.shiftKey);
      if (event.shiftKey) setHovered(under.current);
    };
    const off = () => setShift(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", off);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", off);
    };
  }, []);

  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(() => setToast(undefined), toast.undo ? 5000 : 2500);
    return () => clearTimeout(timer);
  }, [toast, held]);

  const left = shown.length - visible.length;
  useEffect(() => {
    const end = more.current;
    if (!end || !left) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setLength({ shape, count: count + page }), {
      root: end.closest("main"),
      rootMargin: "800px",
    });
    watcher.observe(end);
    return () => watcher.disconnect();
  }, [shape, count, left]);

  const focusRow = (id?: string) => {
    const link = id ? list.current?.querySelector<HTMLElement>(`[data-post="${id}"]`) : undefined;
    link?.focus({ preventScroll: true });
    link?.closest("li")?.scrollIntoView({ block: "nearest" });
  };

  function toggle(id: string, range: boolean) {
    if (range && anchor && chosen.length) setSelected([...new Set([...chosen, ...between(anchor, id)])]);
    else setSelected(chosen.includes(id) ? chosen.filter((one) => one !== id) : [...chosen, id]);
    setAnchor(id);
  }

  /** What to call these posts in a message. */
  const called = (ids: string[]) => (ids.length > 1 ? `${ids.length} posts` : named((all ?? none).find((post) => post.id === ids[0]) ?? { title: "" }));

  /** Rows can leave together, so pressing Delete three times takes three posts. */
  const going = useRef(new Set<string>());
  /** Still fading, latest last, so ⌘Z can catch them before they reach Trash. */
  const fading = useRef<{ ids: string[]; timer: ReturnType<typeof setTimeout> }[]>([]);
  function trash(asked: string[]) {
    const ids = asked.filter((id) => !going.current.has(id));
    if (!ids.length) return;
    const from = shown.findIndex((post) => post.id === ids[0]);
    ids.forEach((id) => going.current.add(id));
    const stays = (post: Post) => !going.current.has(post.id);
    const next = shown.slice(from).find(stays) ?? shown.slice(0, from).findLast(stays);
    // Straight away, so the next press lands on the next row.
    if (list.current?.contains(document.activeElement) || document.activeElement === document.body) focusRow(next?.id);
    setLeaving((now) => [...now, ...ids]);
    const text = `Moved ${called(ids)} to Trash`;
    const timer = setTimeout(
      () => {
        fading.current = fading.current.filter((each) => each.ids !== ids);
        moveToTrash(ids);
        ids.forEach((id) => going.current.delete(id));
        setLeaving((now) => now.filter((id) => !ids.includes(id)));
        setSelected((now) => now.filter((id) => !ids.includes(id)));
        setToast({
          text,
          undo: () => {
            bringBack(ids);
            setToast(undefined);
          },
        });
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220,
    );
    fading.current.push({ ids, timer });
  }

  /** The latest to go, even if it's still on its way. */
  function takeBackLast() {
    const last = fading.current.pop();
    if (!last) return bringBack();
    clearTimeout(last.timer);
    last.ids.forEach((id) => going.current.delete(id));
    setLeaving((now) => now.filter((id) => !last.ids.includes(id)));
    return last.ids;
  }

  // ⌘Z steps back through what went to Trash, long after the message has gone.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, dialog, [contenteditable]");
      if (event.key.toLowerCase() !== "z" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey || typing) return;
      const ids = takeBackLast();
      if (!ids) return;
      event.preventDefault();
      setToast({ text: `Brought back ${called(ids)}` });
      requestAnimationFrame(() => focusRow(ids[0]));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const opening = (id: string) => leaveAt({ id, top: header.current?.closest("main")?.scrollTop ?? 0, count });
  // Back from a post: the same rows, at the same height, on the one you opened.
  const ready = all !== undefined && mode === "ready";
  useLayoutEffect(() => {
    const from = cameFrom();
    const main = header.current?.closest("main");
    if (!ready || !from || !main) return;
    leaveAt(undefined);
    main.scrollTop = from.top;
    const link = list.current?.querySelector<HTMLElement>(`[data-post="${from.id}"]`);
    const row = link?.getBoundingClientRect();
    // Editing moves a post to the top. Then your place matters more than the row.
    if (row && row.top > 0 && row.bottom < innerHeight) link!.focus({ preventScroll: true });
  }, [ready]);

  function rename(post: Post, title?: string) {
    if (renaming !== post.id) return;
    setRenaming(undefined);
    if (title !== undefined && title !== post.title) update([post.id], { title, at: Date.now(), edited: post.status === "published" });
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) focusRow(post.id);
    });
  }

  const menuFor = (post: Post): MenuItem[][] => [
    [
      { label: "Open", icon: "document", run: () => {
          opening(post.id);
          router.push(linkTo(post));
        } },
      { label: "Rename", icon: "pencil", run: () => setRenaming(post.id) },
      {
        label: "Duplicate",
        icon: "copy",
        run: () => {
          const id = duplicate(post.id);
          const hidden = view.tab === "published" || view.pill === "starred";
          setToast({ text: hidden ? `Duplicated ${named(post)}. The copy is in Drafts` : `Duplicated ${named(post)} as a draft` });
          requestAnimationFrame(() => focusRow(id));
        },
      },
      { label: "Open in new tab", icon: "external-link", href: linkTo(post) },
    ],
    [{ label: post.starred ? "Remove from favorites" : "Add to favorites", icon: "star", run: () => update([post.id], { starred: !post.starred }) }],
    [{ label: "Move to Trash", icon: "trash", danger: true, run: () => trash([post.id]) }],
  ];

  function onListKey(event: KeyboardEvent) {
    const id = (event.target as HTMLElement).dataset.post;
    if (event.key === "Escape" && chosen.length) return setSelected([]);
    if (!id || event.metaKey || event.ctrlKey || event.altKey) return;
    const at = visible.findIndex((post) => post.id === id);
    // In the grid, up and down keep to the column.
    const across = grid && list.current ? getComputedStyle(list.current).gridTemplateColumns.split(" ").length : 1;
    const to = {
      ArrowDown: at + across,
      ArrowUp: at - across,
      ...(grid && { ArrowRight: at + 1, ArrowLeft: at - 1 }),
      Home: 0,
      End: visible.length - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      const next = visible[to];
      if (!next) return;
      if (event.shiftKey) {
        setSelected([...new Set([...chosen, ...between(id, next.id)])]);
        setAnchor(id);
      }
      focusRow(next.id);
    } else if (event.key === " " || event.key === "x") {
      event.preventDefault();
      toggle(id, false);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      // Each press counts, but holding it down doesn't clear the list.
      if (!event.repeat) trash(chosen.includes(id) ? chosen : [id]);
    }
  }

  const Row = grid ? Card : compact ? CompactRow : LibraryRow;
  const waiting = !all || mode === "loading";
  const lit = (id?: string) => id !== undefined && (chosen.includes(id) || preview.includes(id));
  const sorted = (sort: View["sort"], label: string) => (
    <button type="button" aria-pressed={view.sort === sort} onClick={() => show({ sort })} className="flex items-center gap-1 justify-self-start hover:text-text-primary aria-pressed:text-text-primary">
      {label}
      {view.sort === sort && <Icon name="arrow-down" size={12} className={sort === "title" ? "rotate-180" : ""} />}
    </button>
  );

  let body: ReactNode;
  if (mode === "failed")
    body = (
      <Empty icon="warning" title="Couldn’t load posts" body="Your posts are safe. Check your connection and try again.">
        <Button
          start={<Icon name="refresh-clockwise" />}
          onClick={() => {
            setMode("loading");
            setTimeout(() => setMode("ready"), 900);
          }}
        >
          Try again
        </Button>
      </Empty>
    );
  else if (all && !waiting && !posts.length)
    body = empty !== "plain" ? (
      // The filters stay, as on Profound, so nothing jumps when the first post arrives.
      <>
        <Filters inset={!compact} />
        <Typewriter minimal={empty === "minimal"} />
      </>
    ) : (
      <Empty icon="content" title="No posts yet" body="Posts you write will show up here, drafts included.">
        <NewPost />
      </Empty>
    );
  else {
    const reason = waiting || shown.length ? undefined : describe(posts, view);
    const rowsOrReason = waiting ? (
      <Skeleton look={grid ? "card" : rows} />
    ) : shown.length ? (
      <ul ref={list} aria-label="Posts" onKeyDown={onListKey} onPointerLeave={() => {
          under.current = undefined;
          setHovered(undefined);
        }} className={`relative ${grid ? cards : ""} ${shift && chosen.length ? "select-none" : ""}`}>
        {visible.map((post, index) => (
          <Row
            key={post.id}
            post={post}
            query={view.query}
            current={post.id === current}
            leaving={leaving.includes(post.id) || (making?.id === post.id && making.stage === "leaving")}
            making={making?.id === post.id ? making : undefined}
            selected={chosen.includes(post.id)}
            preview={preview.includes(post.id)}
            above={lit(visible[index - 1]?.id)}
            below={lit(visible[index + 1]?.id)}
            selecting={chosen.length > 0}
            renaming={renaming === post.id}
            menu={menuFor(post)}
            onFocus={() => setFocused(post.id)}
            onOpen={() => opening(post.id)}
            onHover={() => {
              under.current = post.id;
              if (shift) setHovered(post.id);
            }}
            onSelect={(event: MouseEvent) => toggle(post.id, event.shiftKey)}
            onStar={() => update([post.id], { starred: !post.starred })}
            onRename={(title) => rename(post, title)}
          />
        ))}
      </ul>
    ) : reason && (
      // Profound's empty list, measured from Projects.
      <div className="flex flex-col items-center px-6 pt-32 pb-24 text-center">
        <Icon name={reason.icon} size={24} className="text-[#75736f]" />
        <h2 className="mt-4 max-w-100 truncate font-medium">{reason.title}</h2>
        <p className="mt-2 max-w-78 text-balance text-text-secondary">{reason.body}</p>
        {reason.action && (
          <Button className="mt-4" onClick={() => show(reason.action![1])}>
            {reason.action[0]}
          </Button>
        )}
      </div>
    );
    body = (
      <>
        {!oneRow && <Filters inset={!compact} />}
        {compact && !grid ? (
          <div className="mt-4 overflow-clip rounded-12 shadow-ring">
            <div className={`sticky top-[calc(var(--bar,84px)+44px)] z-15 h-10 border-b border-fill-quaternary bg-bg-secondary text-[12px] leading-4 font-medium text-text-secondary ${columns}`}>
              <button
                type="button"
                role="checkbox"
                aria-label="Select all posts"
                aria-checked={chosen.length === 0 ? false : chosen.length === shown.length ? true : "mixed"}
                disabled={waiting || !shown.length}
                onClick={() => setSelected(chosen.length ? [] : shown.map((post) => post.id))}
                className="-m-2 flex size-[29px] items-center justify-center rounded-6"
              >
                <Checkbox checked={chosen.length > 0 && chosen.length === shown.length} mixed={chosen.length > 0 && chosen.length < shown.length} />
              </button>
              {sorted("title", "Title")}
              <span>Status</span>
              <span>Category</span>
              <span>Written by</span>
              {sorted("edited", "Edited")}
            </div>
            {rowsOrReason}
          </div>
        ) : (
          <div className="mt-4 flex grow flex-col">{rowsOrReason}</div>
        )}
        <div ref={more} />
      </>
    );
  }

  return (
    <AppShell>
      {/* Profound's glass is 70%. Bright covers need more behind the grey text. */}
      <header ref={header} className={`sticky top-0 z-20 shrink-0 backdrop-blur-[8px] ${grid ? "bg-bg-primary/85" : "bg-bg-primary/70"}`}>
        <div className="flex h-12 items-center gap-2 px-6">
          <h1 className="grow text-[18px] leading-6 font-semibold tracking-[-0.25px]">Posts</h1>
          <Search />
          <NewPost />
        </div>
        {oneRow ? <OneRow filters={mode !== "failed" && (!all || posts.length > 0)} /> : <StatusTabs />}
      </header>
      {/* Clips the filters' strip, which runs wider than the page. While the title is hidden it stays tall enough to
          scroll, or a search with few results would pull the title back and push the filters down as you type.
          Scroll anchoring is off for the same reason: it follows a post as the list changes around it. */}
      <div className="flex shrink-0 grow flex-col overflow-x-clip [overflow-anchor:none] [[data-hiding]_&]:min-h-[calc(100dvh+4px)]">
        <div className={`mx-auto flex w-full max-w-[1188px] grow flex-col px-6 pb-24 ${oneRow ? "" : "pt-6"}`}>{body}</div>
      </div>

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
        {chosen.length > 0 && !leaving.length && (
          <div role="toolbar" aria-label="Selected posts" className={`pointer-events-auto flex h-11 items-center gap-1 rounded-12 bg-bg-secondary pr-2 pl-4 shadow-popover ${s.toast}`}>
            <span className="mr-3 tabular-nums">{chosen.length} selected</span>
            <Button mode="ghost" start={<Icon name="star" />} onClick={() => update(chosen, { starred: true })}>
              Add to favorites
            </Button>
            <Button mode="ghost" start={<Icon name="trash" />} onClick={() => trash(chosen)}>
              Move to Trash
            </Button>
            <Button mode="ghost" aria-label="Clear selection" data-tip="Clear selection" data-keys="Esc" onClick={() => setSelected([])} start={<Icon name="close" />} />
          </div>
        )}
        <AskBar suggest={ask === "suggest"} onReveal={reveal} />
      </div>
      {lab && <LabControls />}
    </AppShell>
  );
}
