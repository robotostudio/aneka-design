import type { JSONContent } from "@tiptap/react";
import { useSyncExternalStore } from "react";

/** Everything here is faked: saves are timers, and the "server" is this browser. */
export type Post = { title: string; slug: string; slugTouched: boolean; body: JSONContent };
export type Published = {
  title: string;
  slug: string;
  body: JSONContent;
  at: number;
  /** URLs it had before. They send people to this one. */
  from?: string[];
};

/** What readers get. A URL that was live keeps working, whoever publishes. */
export function publishedAs({ title, slug, body }: Pick<Post, "title" | "slug" | "body">, before?: Published): Published {
  const from = new Set(before?.from);
  if (before?.slug) from.add(before.slug);
  from.delete(slug);
  return { title, slug, body, at: Date.now(), from: [...from] };
}
export type SaveStatus = "new" | "saving" | "saved" | "offline" | "failed";
export type Connection = "online" | "offline" | "failing";

export type State = {
  post: Post;
  /** Goes up when a different post is loaded, so the editor starts afresh. */
  loaded: number;
  status: SaveStatus;
  /** Has words that aren't saved. */
  dirty: boolean;
  savedAt?: number;
  dirtySince?: number;
  connection: Connection;
  published?: Published;
  publishing: boolean;
};

/**
 * Each lab direction keeps its own draft. The Ask bar in Posts also reads and writes these
 * copies (posts/ask/publish.ts), so tell that session before changing their name or shape.
 */
let key = "";
const emptyBody: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
export const blankPost: Post = { title: "", slug: "", slugTouched: false, body: emptyBody };

let state: State = {
  post: blankPost,
  loaded: 0,
  status: "new",
  dirty: false,
  connection: "online",
  publishing: false,
};
let listening = false;
let leaving: ((last: State) => void) | undefined;
let revision = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let publishTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Called with how a post was left, when another one opens before it had saved or gone live. */
export const whenLeaving = (tell?: (last: State) => void) => {
  leaving = tell;
};

export const getState = () => state;
/** Which post is open. */
export const getDraft = () => key;
/** False once another post has taken its place, which happens before the last one has finished closing. */
export const isOpen = (draft: string) => key === draft;
export const useWrite = () => useSyncExternalStore(subscribe, getState, getState);

export function isBlank({ title, body }: Post) {
  const [first, ...rest] = body.content ?? [];
  return (
    !title.trim() && rest.length === 0 && (!first || (first.type === "paragraph" && !first.content))
  );
}

/** Kept on every key press, so a reload never loses words even if the save hasn't landed. */
function keepInBrowser() {
  const { post, dirty, savedAt, published } = state;
  try {
    if (!savedAt && isBlank(post)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ post, dirty, savedAt, published }));
  } catch {
    // The browser's storage is full. The post still works until the tab closes.
  }
}

/** Leaving doesn't stop a publish that's on its way, so it goes live as you go. Returns true if there was one. */
export function landPublish() {
  clearTimeout(publishTimer);
  if (!state.publishing) return false;
  const online = state.connection === "online";
  // Nobody's told, because this can run while React is rendering, and the post is closing anyway.
  state = { ...state, publishing: false, published: online ? publishedAs(state.post, state.published) : state.published };
  if (online) keepInBrowser();
  return online;
}

export function start(draft: string, first: Post = blankPost, published?: Published) {
  if (key === draft) return;
  const landed = landPublish();
  if (leaving && (landed || state.dirty)) {
    const [tell, last] = [leaving, state];
    // This runs while React is rendering, so the list hears about it just after.
    queueMicrotask(() => tell(last));
  }
  leaving = undefined;
  key = draft;
  clearTimeout(timer);
  state = {
    post: first,
    loaded: state.loaded + 1,
    status: isBlank(first) ? "new" : "saved",
    dirty: false,
    savedAt: isBlank(first) ? undefined : Date.now(),
    connection: "online",
    published,
    publishing: false,
  };
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? "null");
    if (kept?.post) {
      state = { ...state, ...kept, status: kept.dirty ? "saving" : "saved" };
      if (kept.dirty) timer = setTimeout(save, 400);
    }
  } catch {
    localStorage.removeItem(key);
  }
  if (!navigator.onLine) state = { ...state, connection: "offline", status: "offline" };
  if (listening) return;
  listening = true;
  addEventListener("offline", () => setConnection("offline"));
  addEventListener("online", () => setConnection("online"));
}

function save() {
  clearTimeout(timer);
  if (!state.dirty) return;
  if (state.connection === "offline") return set({ status: "offline" });
  const saving = revision;
  set({ status: "saving" });
  timer = setTimeout(() => {
    if (state.connection === "offline") return set({ status: "offline" });
    if (state.connection === "failing") {
      set({ status: "failed" });
      timer = setTimeout(save, 6000);
      return;
    }
    // Typed during the save, so those words still need saving.
    if (revision !== saving) return save();
    set({ status: "saved", dirty: false, savedAt: Date.now(), dirtySince: undefined });
    keepInBrowser();
  }, 450);
}
export const saveNow = save;

export function edit(patch: Partial<Post>) {
  const post = { ...state.post, ...patch };
  if (!state.savedAt && isBlank(post)) {
    clearTimeout(timer);
    set({ post, status: state.connection === "offline" ? "offline" : "new", dirty: false });
    return keepInBrowser();
  }
  revision++;
  const stuck = state.status === "failed" || state.status === "offline";
  set({
    post,
    dirty: true,
    dirtySince: state.dirtySince ?? Date.now(),
    status: stuck ? state.status : "saving",
  });
  keepInBrowser();
  if (stuck) return;
  clearTimeout(timer);
  timer = setTimeout(save, 700);
}

export function setConnection(connection: Connection) {
  set({ connection });
  if (connection === "offline") {
    clearTimeout(timer);
    return set({ status: "offline" });
  }
  if (state.dirty) return save();
  set({ status: state.savedAt ? "saved" : "new" });
}

export function load(post: Post) {
  clearTimeout(timer);
  clearTimeout(publishTimer);
  revision++;
  set({
    post,
    loaded: state.loaded + 1,
    status: "new",
    dirty: false,
    savedAt: undefined,
    dirtySince: undefined,
    published: undefined,
    publishing: false,
    connection: "online",
  });
  keepInBrowser();
  if (!isBlank(post)) edit({});
}

export function publish() {
  set({ publishing: true });
  publishTimer = setTimeout(() => {
    // Lost the connection, or typed more, while it was going out.
    if (state.connection !== "online") return set({ publishing: false });
    set({ publishing: false, published: publishedAs(state.post, state.published) });
    keepInBrowser();
  }, 900);
}

export function hasUnpublishedChanges({ post, published }: State) {
  return (
    !!published &&
    (published.title !== post.title ||
      published.slug !== post.slug ||
      JSON.stringify(published.body) !== JSON.stringify(post.body))
  );
}

export const clock = (time = Date.now()) =>
  new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
