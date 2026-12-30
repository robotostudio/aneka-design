import { useSyncExternalStore } from "react";
import { select } from "./format";
import { manyPosts, samplePosts } from "./samples";

export type Status = "draft" | "published";
export type Post = {
  id: string;
  title: string;
  slug: string;
  status: Status;
  /** Live, with edits that aren't. It's a note on the row, not a third status. */
  edited?: boolean;
  category?: string;
  by: string;
  at: number;
  /** Samples only: how many minutes old it should always look. Editing it makes `at` real. */
  age?: number;
  cover?: string;
  starred?: boolean;
  trashed?: boolean;
};

/** What the list is showing. It's kept, so coming back from a post finds the list as you left it. */
export type View = {
  tab: "all" | Status;
  pill: "all" | "mine" | "starred";
  by: string[];
  category: string[];
  sort: "edited" | "title";
  query: string;
};
export const everything: View = { tab: "all", pill: "all", by: [], category: [], sort: "edited", query: "" };

/** Cards or rows. Kept for good, unlike what the list is showing. */
export type Layout = "grid" | "list";
export type Mode = "ready" | "loading" | "failed";
/** The row the Ask bar is working on. It isn't kept, so leaving halfway never strands a post that says it's being written. */
export type Making = {
  id: string;
  stage: "writing" | "publishing" | "landed" | "leaving";
  kind: "draft" | "publish" | "show";
  /** How it was before, so a filter it no longer matches lets you see it change first. */
  was?: Post;
};
type State = { posts?: Post[]; view: View; layout: Layout; mode: Mode; making?: Making };

const postsKey = "aneka-posts-1";
const viewKey = "aneka-posts-view";
const layoutKey = "aneka-posts-layout";
let state: State = { view: everything, layout: "list", mode: "ready" };
const initial = state;
let started = false;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function read<T>(storage: Storage, key: string): T | undefined {
  try {
    return JSON.parse(storage.getItem(key) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}

function keep(storage: Storage, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. Changes last until the tab closes.
  }
}

/**
 * Samples keep their age, so a demo never opens on a week-old list. What you've really edited in the last hour stays
 * above them, or a sample that's always "just now" would jump over it on every reload.
 */
function fresh(posts: Post[]) {
  const now = Date.now();
  const recent = posts.filter((post) => post.age === undefined && now - post.at < 60 * 60_000).map((post) => post.at);
  const under = Math.min(now, ...recent.map((at) => at - 1000));
  return posts.map((post) => (post.age === undefined ? post : { ...post, at: Math.min(now - post.age * 60_000, under) }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    set({
      posts: fresh(read<Post[]>(localStorage, postsKey) ?? samplePosts()),
      view: { ...everything, ...read<View>(sessionStorage, viewKey) },
      layout: read<Layout>(localStorage, layoutKey) ?? "list",
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

const usePart = <T,>(part: (state: State) => T) => useSyncExternalStore(subscribe, () => part(state), () => part(initial));

/** Undefined until the browser's copy is read. */
export const usePosts = () => usePart((now) => now.posts);
export const useView = () => usePart((now) => now.view);
export const useLayout = () => usePart((now) => now.layout);
export const useMode = () => usePart((now) => now.mode);
export const useMaking = () => usePart((now) => now.making);

/** Set aside while a lab page shows what an empty workspace looks like. */
let aside: Post[] | undefined;

function commit(posts: Post[]) {
  set({ posts });
  const all = aside ? [...posts, ...aside] : posts;
  if (all.length < 500) keep(localStorage, postsKey, all);
}

export function show(patch: Partial<View>) {
  const view = { ...state.view, ...patch };
  set({ view });
  keep(sessionStorage, viewKey, view);
}

export function setLayout(layout: Layout) {
  set({ layout });
  keep(localStorage, layoutKey, layout);
}

export function update(ids: string[], change: Partial<Post>) {
  // Once it has really been edited, its age is real too.
  const real = change.at === undefined ? change : { ...change, age: undefined };
  commit((state.posts ?? []).map((post) => (ids.includes(post.id) ? { ...post, ...real } : post)));
}

/** What went to Trash, latest last, so ⌘Z can step back through it. */
let gone: string[][] = [];

export function moveToTrash(ids: string[]) {
  gone.push(ids);
  update(ids, { trashed: true });
}

/** Brings back these posts, or the last ones that went. */
export function bringBack(ids = gone.at(-1)) {
  if (!ids) return;
  gone = gone.filter((each) => each !== ids);
  update(ids, { trashed: false });
  return ids;
}

/** Where you were in the list when you opened a post, so coming back finds it again. Used once. */
let place: { id: string; top: number; count: number } | undefined;
export const leaveAt = (next: typeof place) => {
  place = next;
};
export const cameFrom = () => place;

/** For a post that starts in Write. Adding the same id again changes nothing. */
export function add(post: Pick<Post, "id" | "title" | "slug"> & Partial<Post>) {
  const posts = state.posts ?? [];
  if (posts.some((one) => one.id === post.id)) return;
  commit([{ status: "draft", by: "You", at: Date.now(), ...post }, ...posts]);
}

export function duplicate(id: string) {
  const posts = state.posts ?? [];
  const post = posts.find((one) => one.id === id);
  if (!post) return;
  const copy: Post = {
    ...post,
    id: crypto.randomUUID(),
    title: post.title && `Copy of ${post.title}`,
    slug: post.slug && `${post.slug}-copy`,
    status: "draft",
    edited: false,
    starred: false,
    by: "You",
    at: Date.now(),
    age: undefined,
  };
  commit([copy, ...posts]);
  return copy.id;
}

let settle: ReturnType<typeof setTimeout> | undefined;

/** Marks a row as being written, or as just landed, which wears off by itself. */
export function setMaking(making?: Making) {
  clearTimeout(settle);
  set({ making });
  if (making?.stage !== "landed") return;
  settle = setTimeout(() => {
    const post = state.posts?.find((one) => one.id === making.id);
    const gone = making.was && post && !select([post], state.view).length && select([making.was], state.view).length;
    if (!gone) return set({ making: undefined });
    set({ making: { ...making, stage: "leaving" } });
    settle = setTimeout(() => set({ making: undefined }), 220);
  }, 1600);
}

/** Takes back a draft the Ask bar made. It leaves the way a trashed row does, then the gap closes. */
export function takeBack(id: string, keep: boolean) {
  setMaking({ id, stage: "leaving", kind: "draft" });
  settle = setTimeout(() => {
    set({ making: undefined });
    if (keep) update([id], { trashed: true });
    else commit((state.posts ?? []).filter((post) => post.id !== id));
  }, 220);
}

export const setMode = (mode: Mode) => set({ mode });

/** Shows no posts, without touching the ones you have. Anything started meanwhile joins them after. */
export function pretendEmpty() {
  aside = state.posts ?? [];
  set({ posts: [], view: everything, mode: "ready" });
  return () => {
    const posts = [...(state.posts ?? []), ...(aside ?? [])];
    aside = undefined;
    // The filters come back too, as they would after a reload.
    set({ posts, view: { ...everything, ...read<View>(sessionStorage, viewKey) } });
  };
}

export function reset(size: "sample" | "empty" | "many") {
  show(everything);
  gone = [];
  set({ mode: "ready" });
  commit(size === "empty" ? [] : size === "many" ? manyPosts() : samplePosts());
}
