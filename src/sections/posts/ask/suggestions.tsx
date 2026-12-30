"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { fold } from "../format";
import type { Post } from "../store";
import { canPublish } from "./publish";
import { skills } from "./scenarios";
import s from "./suggestions.module.css";

export type Row = {
  key: string;
  icon: ReactNode;
  text: string;
  /** The part you typed. It stays bright and the rest goes grey. */
  match?: [number, number];
  about?: string;
  pick: (from?: DOMRect) => void;
};

const titled = (posts: Post[]) => posts.filter((post) => !post.trashed && post.title).sort((a, b) => b.at - a.at);
const live = (post: Post) => `Publish @${post.title}`;
const after = (post: Post) => `Write a follow-up to @${post.title}`;

/** Things to ask, from the posts that are really there. Best first. */
export function ideas(posts: Post[]) {
  const all = titled(posts);
  if (!all.length) return ["Write our first post"];
  // Short enough to read whole in the field.
  const short = all.filter((post) => post.title.length <= 34);
  const newest = short[0];
  const draft = short.find((post) => post.status === "draft");
  return [
    all.some((post) => post.status === "draft") || !all.length ? skills[0].ask : "",
    newest ? after(newest) : "",
    all.some((post) => post.edited) ? "Which posts have unpublished edits?" : "",
    draft ? live(draft) : "",
  ].filter(Boolean);
}

/** What could finish the words so far. Ones that start the same way come before ones that only mention them. */
export function complete(text: string, posts: Post[], list: string[]): { text: string; match?: [number, number] }[] {
  const typed = fold(text.trim());
  if (!typed) return list.slice(0, 3).map((one) => ({ text: one }));
  const found = [...new Set([...list, ...titled(posts).map(after), ...titled(posts).filter(canPublish).map(live)])]
    .map((one) => ({ text: one, at: fold(one).indexOf(typed) }))
    // One letter in the middle of a word isn't a match anyone meant.
    .filter(({ text: one, at }) => fold(one) !== typed && (at === 0 || (at > 0 && typed.length > 2)));
  return found
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0))
    .slice(0, 4)
    .map(({ text: one, at }) => ({ text: one, match: [at, at + typed.length] }));
}

/** The light keeps one pace, so a longer sentence takes longer to cross. */
const crossing = (ask: string) => (ask.length + 2) * 62;

/**
 * After Cosmos's search field: "Try" stays put while the example changes.
 * The light crosses each sentence twice. As it leaves the end the second time, the sentence goes with it.
 * It holds still while you're in the field, so Tab always takes the one you're reading.
 */
export function useTries(list: string[], paused: boolean) {
  const [now, setNow] = useState<{ at: number; stage: "first" | "last" | "leaving" }>({ at: 0, stage: "first" });
  if (paused && now.stage !== "first") setNow({ ...now, stage: "first" });
  const ask = list[now.at % Math.max(1, list.length)] ?? "";
  const pass = crossing(ask);
  useEffect(() => {
    if (paused || now.stage === "first") return;
    const timer = setTimeout(
      () => setNow(({ at, stage }) => (stage === "last" ? { at, stage: "leaving" } : { at: at + 1, stage: "first" })),
      // The light is past the last letter 84% of the way through.
      now.stage === "last" ? pass * 0.84 : 420,
    );
    return () => clearTimeout(timer);
  }, [now, paused, pass]);
  return {
    ask,
    leaving: now.stage === "leaving",
    onPassed: () => !paused && setNow((was) => (was.stage === "first" ? { ...was, stage: "last" } : was)),
  };
}

const Tab = () => (
  <kbd className={`ml-auto shrink-0 rounded-4 bg-fill-quaternary px-1 font-sans text-[12px] leading-4.5 text-text-tertiary shadow-ring ${s.fade}`}>tab</kbd>
);

export function Try({ ask, leaving, hint, onPassed }: { ask: string; leaving: boolean; hint: boolean; onPassed: () => void }) {
  const words = `‘${ask.replace("@", "")}’`;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center gap-1 text-text-tertiary">
      Try
      <span
        key={ask}
        // Cosmos widens the light with the sentence too: 2px for each letter.
        style={{ "--spread": `${words.length * 2}px`, "--pass": `${crossing(ask)}ms` } as CSSProperties}
        onAnimationIteration={onPassed}
        data-leaving={leaving || undefined}
        className={`truncate ${s.try}`}
      >
        {words}
      </span>
      {hint && <Tab />}
    </span>
  );
}

/** The rest of the best match, in the field after your words. */
export function Rest({ text, rest }: { text: string; rest: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center gap-2 text-text-tertiary">
      <span className="truncate whitespace-pre">
        <span className="invisible">{text}</span>
        {rest}
      </span>
      <Tab />
    </span>
  );
}

function Words({ text, match }: Pick<Row, "text" | "match">) {
  if (!match) return text;
  const [from, to] = match;
  return (
    <span className="text-text-tertiary">
      {text.slice(0, from)}
      <span className="text-text-primary">{text.slice(from, to)}</span>
      {text.slice(to)}
    </span>
  );
}

/** Your recent posts, to ask about. */
export const PostShelf = ({ posts, onMention }: { posts: Post[]; onMention: (post: Post) => void }) => (
  <>
    <p className="flex h-9 items-end px-4 pb-1.5 text-[12px] leading-4 text-text-tertiary">Ask about a post</p>
    <Posts posts={titled(posts).slice(0, 10)} onMention={onMention} />
  </>
);

/** Fades whichever edge has more behind it. */
function Posts({ posts, onMention }: { posts: Post[]; onMention: (post: Post) => void }) {
  const [edge, setEdge] = useState({ left: false, right: true });
  return (
    <div
      onScroll={(event) => {
        const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget;
        const next = { left: scrollLeft > 4, right: scrollLeft + clientWidth < scrollWidth - 4 };
        if (next.left !== edge.left || next.right !== edge.right) setEdge(next);
      }}
      data-left={edge.left || undefined}
      data-right={edge.right || undefined}
      className={`flex gap-2 overflow-x-auto px-4 pt-1 pb-3 ${s.posts}`}
    >
      {posts.map((post) => (
        <button key={post.id} type="button" tabIndex={-1} title={post.title} onClick={() => onMention(post)} className="group/post w-26 shrink-0 text-left">
          <span className="flex h-16 items-center justify-center overflow-hidden rounded-8 bg-bg-primary shadow-ring group-hover/post:shadow-[0_0_0_1px_var(--color-fill-tertiary)]">
            {post.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.cover.replace(/\/132\/132$/, "/312/192")} alt="" draggable={false} className="size-full object-cover" />
            ) : (
              <Icon name="content" className="text-text-tertiary" />
            )}
          </span>
          <span className="mt-1.5 block truncate text-[12px] leading-4 text-text-secondary group-hover/post:text-text-primary">{post.title}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * One panel for everything the bar offers: ideas, completions, posts and skills.
 * It sits above the field, so the best match is at the bottom, nearest the cursor. The shelf is at the top,
 * so when they fold away nothing below them moves.
 */
export function Suggestions({
  id,
  open,
  over,
  shelf,
  active,
  onActive,
  ...now
}: {
  id: string;
  open: boolean;
  /** There's a conversation behind it. */
  over: boolean;
  /** Best first. */
  rows: Row[];
  /** Said when there are no rows. */
  none?: string;
  /** The shelf shows while the field is empty. */
  recent: boolean;
  /** Something to pick from above the ideas, such as recent posts. */
  shelf?: ReactNode;
  active: number;
  onActive: (index: number) => void;
}) {
  // While it fades away it keeps what it was showing, so nothing changes on the way out.
  const signature = `${now.rows.map((row) => row.key + row.match).join()}|${now.recent}|${now.none}`;
  const [kept, setKept] = useState({ ...now, signature });
  if (open && kept.signature !== signature) setKept({ ...now, signature });
  const { rows, recent, none } = open ? now : kept;

  const list = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const inner = list.current;
    if (!inner) return;
    const watch = new ResizeObserver(() => setHeight(inner.offsetHeight));
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);

  return (
    <div
      data-open={open || undefined}
      inert={!open}
      // Keeps the cursor in the field.
      onPointerDown={(event) => event.preventDefault()}
      onPointerLeave={() => onActive(-1)}
      className={`absolute z-10 cursor-default overflow-hidden ${over ? "inset-x-2 bottom-full rounded-12 bg-bg-primary" : "inset-x-0 bottom-[calc(100%+8px)] rounded-16 bg-bg-secondary"} ${s.panel}`}
    >
      <div className={s.fold} data-open={recent || undefined}>
        <div>{shelf}</div>
      </div>
      <div style={{ height }} className={`flex flex-col justify-end overflow-hidden ${s.height}`}>
        <div ref={list} role="listbox" id={`${id}-rows`} aria-label="Suggestions" className="flex shrink-0 flex-col-reverse p-2">
          {rows.map((row, index) => (
            <div
              key={row.key}
              id={`${id}-row-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerMove={() => index !== active && onActive(index)}
              onClick={(event) => row.pick(event.currentTarget.querySelector("[data-text]")?.getBoundingClientRect())}
              className={`flex h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-8 px-2 text-[14px] leading-5.5 ${index === active ? "bg-bg-tertiary" : ""} ${s.row}`}
            >
              <span className="flex size-5 shrink-0 items-center justify-center text-[#75736f]">{row.icon}</span>
              <span data-text className={row.about ? "shrink-0" : "truncate"}>
                <Words text={row.text} match={row.match} />
              </span>
              {row.about && <span className="truncate text-text-tertiary">{row.about}</span>}
              {index === active && <span className="ml-auto pr-1 text-[12px] text-text-tertiary">↵</span>}
            </div>
          ))}
          {!rows.length && none && <p className="flex h-9 items-center px-2 text-[14px] text-text-tertiary">{none}</p>}
        </div>
      </div>
    </div>
  );
}

/** A small cover beside a post's name. */
export const Mini = ({ post }: { post: Post }) =>
  post.cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={post.cover} alt="" className="size-5 rounded-4 object-cover" />
  ) : (
    <Icon name="content" />
  );

/**
 * The question travels from where it was, a row or the field, into the conversation. The panel grows behind it.
 * `opening` is false when a conversation is already there.
 */
export function send(bar: HTMLElement, from: DOMRect, opening: boolean) {
  const thread = bar.querySelector<HTMLElement>("[data-thread]");
  const log = bar.querySelector<HTMLElement>("[role=log]");
  const bubble = [...bar.querySelectorAll<HTMLElement>("[data-bubble]")].at(-1);
  if (!thread || !log || !bubble || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Measured where it ends up, not where the opening has got to.
  thread.style.transition = "none";
  log.scrollTop = log.scrollHeight;
  const to = bubble.getBoundingClientRect();
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  if (opening) thread.animate([{ gridTemplateRows: "0fr" }, { gridTemplateRows: "1fr" }], { duration: 380, easing });

  const traveller = bubble.cloneNode(true) as HTMLElement;
  traveller.setAttribute("aria-hidden", "true");
  traveller.removeAttribute("data-bubble");
  Object.assign(traveller.style, { position: "fixed", left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, margin: "0", zIndex: "20", pointerEvents: "none" });
  bar.append(traveller);
  bubble.style.visibility = "hidden";
  const style = getComputedStyle(bubble);
  const x = from.left - to.left - parseFloat(style.paddingLeft);
  const y = from.top + (from.height - 22) / 2 - to.top - parseFloat(style.paddingTop);
  traveller.animate([{ transform: `translate(${x}px, ${y}px)`, backgroundColor: "transparent" }, { backgroundColor: style.backgroundColor, offset: 0.5 }, { transform: "none" }], {
    duration: 420,
    easing,
  }).onfinish = () => {
    traveller.remove();
    bubble.style.visibility = "";
    thread.style.transition = "";
  };
}
