import { useSyncExternalStore } from "react";
import { here, make, sampleAbout, samplePage, read, write, type About, type Block, type BlockType, type Data } from "./blocks";

type Page = { blocks: Block[]; about: About };
type State = Page & {
  /** What visitors see. A new page has nothing yet. */
  live?: Page;
  past: Page[];
  future: Page[];
  saving: boolean;
  savedAt?: number;
  publishing: boolean;
};
export type PageKey = "pricing" | "new";

const rest = { past: [], future: [], saving: false, publishing: false };
const first: Record<PageKey, State> = {
  pricing: { blocks: samplePage, about: sampleAbout, live: { blocks: samplePage, about: sampleAbout }, ...rest },
  new: { blocks: [], about: { title: "", path: "/", summary: "" }, ...rest },
};
const storeKey = (page: PageKey) => `aneka-page-${page}-3`;

const states = { ...first };
/** The page that's open. Timers remember their own, so leaving one early never writes into the next. */
let open: PageKey = "pricing";
let state = states[open];
const started = new Set<PageKey>();
const listeners = new Set<() => void>();

function set(patch: Partial<State>, page = open) {
  states[page] = { ...states[page], ...patch };
  if (page === open) state = states[page];
  for (const listener of listeners) listener();
}

const now = (): Page => ({ blocks: state.blocks, about: state.about });

const saveTimers: Partial<Record<PageKey, ReturnType<typeof setTimeout>>> = {};
function save(page = open) {
  clearTimeout(saveTimers[page]);
  const { blocks, about, live } = states[page];
  try {
    localStorage.setItem(storeKey(page), JSON.stringify({ blocks, about, live }));
  } catch {
    // Lasts until the tab closes.
  }
  set({ saving: false, savedAt: Date.now() }, page);
}
function saveSoon() {
  const page = open;
  clearTimeout(saveTimers[page]);
  saveTimers[page] = setTimeout(() => save(page), 700);
}

const subscribers = Object.fromEntries(
  (Object.keys(first) as PageKey[]).map((page) => [
    page,
    (listener: () => void) => {
      open = page;
      state = states[page];
      listeners.add(listener);
      if (!started.has(page)) {
        started.add(page);
        try {
          const kept = JSON.parse(here(localStorage.getItem(storeKey(page)) ?? "null"));
          if (kept?.blocks && kept?.about) set({ blocks: kept.blocks, about: kept.about, live: kept.live }, page);
        } catch {
          // Starts from the sample.
        }
        addEventListener("pagehide", () => states[page].saving && save(page));
      }
      return () => {
        listeners.delete(listener);
      };
    },
  ]),
) as Record<PageKey, (listener: () => void) => () => void>;

export const usePage = (page: PageKey) => useSyncExternalStore(subscribers[page], () => states[page], () => first[page]);
export const getPage = () => state;

/** Typing in one place counts as one step back, until there's a pause. */
let last = { what: "", at: 0 };

const commit = (blocks: Block[], what = "") => apply({ blocks }, what);
function apply(patch: Partial<Page>, what: string) {
  // A page being written is one step, however long it takes.
  const same = what !== "" && what === last.what && (what.startsWith("build") || Date.now() - last.at < 1200);
  last = { what, at: Date.now() };
  set({ ...patch, past: same ? state.past : [...state.past.slice(-99), now()], future: [], saving: true });
  saveSoon();
}

function step(from: "past" | "future", to: "past" | "future") {
  const next = state[from].at(-1);
  if (!next) return;
  last = { what: "", at: 0 };
  set({ ...next, [from]: state[from].slice(0, -1), [to]: [...state[to], now()], saving: true });
  saveSoon();
}
export const undo = () => step("past", "future");
export const redo = () => step("future", "past");

const newId = () => `block-${crypto.randomUUID().slice(0, 8)}`;

export function edit(id: string, path: string, value: unknown) {
  commit(
    state.blocks.map((block) => (block.id === id ? { ...block, data: write(block.data, path, value) } : block)),
    `${id} ${path}`,
  );
}
/** Puts a finished block on the page. Blocks with the same `what` come back off in one undo. */
export function place(block: Block, at: number, what = "") {
  const mine = { ...block, id: newId() };
  commit([...state.blocks.slice(0, at), mine, ...state.blocks.slice(at)], what);
  return mine.id;
}
export function begin(about: About, blocks: Block[], what = "") {
  apply({ about, blocks: blocks.map((block) => ({ ...block, id: newId() })) }, what);
}
const slug = (title: string) => `/${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "")}`;
export const describe = (patch: Partial<About>, what = `about ${Object.keys(patch)}`) => {
  // The URL follows the title until someone changes it, or people already have the link.
  const follows = patch.title !== undefined && patch.path === undefined && !state.live && state.about.path === slug(state.about.title);
  apply({ about: { ...state.about, ...patch, ...(follows ? { path: slug(patch.title!) } : {}) } }, what);
};
export function change(id: string, patch: Partial<Pick<Block, "layout" | "tone">>) {
  commit(state.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)));
}
/** `to` is the place it ends up in. */
export function move(id: string, to: number) {
  const from = state.blocks.findIndex((block) => block.id === id);
  if (from < 0 || to < 0 || to >= state.blocks.length || from === to) return false;
  const blocks = [...state.blocks];
  blocks.splice(to, 0, ...blocks.splice(from, 1));
  commit(blocks);
  return true;
}
export function insert(type: BlockType, layout: string, at: number) {
  const block = make(type, newId(), { layout });
  commit([...state.blocks.slice(0, at), block, ...state.blocks.slice(at)]);
  return block.id;
}
export function duplicate(id: string) {
  const at = state.blocks.findIndex((block) => block.id === id);
  if (at < 0) return;
  const copy = { ...state.blocks[at], id: newId() };
  commit([...state.blocks.slice(0, at + 1), copy, ...state.blocks.slice(at + 1)]);
  return copy.id;
}
export const remove = (id: string) => commit(state.blocks.filter((block) => block.id !== id));

/** Plans, questions, rows: anything there's more than one of, at any depth. `featured` keeps the highlighted plan right. */
export function changeList(id: string, path: string, next: (items: Data[]) => Data[], featured?: (now: number) => number) {
  commit(
    state.blocks.map((block) => {
      if (block.id !== id) return block;
      const data: Data = write(block.data, path, next((read(block.data, path) as Data[] | undefined) ?? []));
      if (path === "items" && featured && typeof data.featured === "number") data.featured = featured(data.featured);
      return { ...block, data };
    }),
  );
}
export function moveItem(id: string, path: string, from: number, to: number) {
  if (from === to) return;
  changeList(
    id,
    path,
    (items) => {
      const next = [...items];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    },
    (one) => (one === from ? to : one > from && one <= to ? one - 1 : one < from && one >= to ? one + 1 : one),
  );
}

export function publish() {
  if (state.publishing) return;
  const page = open;
  const going = now();
  set({ publishing: true });
  setTimeout(() => {
    // Started again meanwhile.
    if (!states[page].publishing) return;
    set({ live: going, publishing: false }, page);
    save(page);
  }, 900);
}
export const isLive = ({ blocks, about, live }: State) =>
  !!live &&
  ((blocks === live.blocks && about === live.about) || JSON.stringify({ blocks, about }) === JSON.stringify({ blocks: live.blocks, about: live.about }));

export function startAgain() {
  last = { what: "", at: 0 };
  set({ savedAt: undefined, live: undefined, ...first[open] });
  save();
  set({ savedAt: undefined });
}

export const clock = (time: number) => new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
