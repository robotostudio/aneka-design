import { useSyncExternalStore } from "react";
import { dropFiles, readFile, readFiles, saveFile } from "./files";
import { sampleLibrary, sampleUploads } from "./samples";

export type Upload =
  | { status: "waiting" | "uploading"; progress: number }
  /** Something went wrong on the way. The same file can be tried again. */
  | { status: "failed"; reason: string; progress: number }
  /** The file itself can't be used, so there's nothing to retry. */
  | { status: "refused"; reason: string };

export type MediaItem = {
  id: string;
  kind: "image" | "video";
  name: string;
  title: string;
  /** The default for new posts. Each post keeps its own copy. */
  alt: string;
  /** Written for the person, and not used anywhere until they accept it. */
  suggestion?: string;
  suggesting?: boolean;
  decorative: boolean;
  caption: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  /** Bytes. */
  size: number;
  /** Seconds. */
  duration?: number;
  by: string;
  at: number;
  /** In Trash. Posts that use it still show it. */
  deleted?: boolean;
  deletedAt?: number;
  /** The file came from this computer and lives in the browser's storage. */
  local?: boolean;
  upload?: Upload;
  /** Dropped into a post and then refused. Only that post hears about it, and why. */
  aside?: boolean;
};

export type Incoming = {
  name: string;
  type: string;
  size: number;
  src?: string;
  thumb?: string;
  width?: number;
  height?: number;
  duration?: number;
  suggestion?: string;
  blob?: Blob;
  /** Why this place can't take it, such as a video where only pictures go. */
  refuse?: string;
  /** The first try loses its connection. */
  drops?: boolean;
};

const key = "aneka-media-1";
let items: MediaItem[] | undefined;
/** Suggestions wait here until their upload lands. */
const pending = new Map<string, { suggestion?: string; drops?: boolean }>();
const listeners = new Set<() => void>();
let connection: "online" | "failing" = "online";

function commit(next: MediaItem[]) {
  items = next;
  for (const listener of listeners) listener();
  const settled = next.filter((item) => !item.upload).map((item) => ({ ...item, suggesting: undefined }));
  try {
    localStorage.setItem(key, JSON.stringify(settled));
  } catch {
    // Storage is full or blocked. Changes last until the tab closes.
  }
}

/** Samples used to load from the web, and a browser that saved them then still has those addresses. */
const saves = new Set([...sampleLibrary(), ...sampleUploads()].map((item) => item.src));
function here(address: string) {
  if (address.endsWith("/cc0-videos/flower.mp4")) return "/samples/flower.mp4";
  const [, id, width] = /picsum\.photos\/id\/(\d+)\/(\d+)/.exec(address) ?? [];
  return id && saves.has(`/samples/${id}-1600.webp`) ? `/samples/${id}-${Number(width) > 640 ? 1600 : 640}.webp` : address;
}

/**
 * Samples always look as old as they were meant to, so a demo never opens on week-old files. What was really uploaded
 * in the last hour stays above them, as in Posts.
 */
function fresh(saved: MediaItem[]) {
  const now = Date.now();
  const dates = new Map(sampleLibrary().map((item) => [item.id, item.at]));
  // Its id is from when the sample workspace was Acme.
  dates.set("sample-acme-logo-light.png", dates.get("sample-roboto-logo-light.png") ?? now);
  const recent = saved.filter((item) => !dates.has(item.id) && now - item.at < 60 * 60_000).map((item) => item.at);
  const under = Math.min(now, ...recent.map((at) => at - 1000));
  return saved.map((item) => {
    const at = dates.get(item.id);
    return at === undefined ? item : { ...item, at: Math.min(at, under) };
  });
}

async function start() {
  let saved: MediaItem[] | undefined;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined;
  } catch {
    // Starts again from the samples.
  }
  // Anything added while this was loading stays on top.
  if (!saved) return commit([...(items ?? []), ...sampleLibrary()]);
  const files = saved.some((item) => item.local) ? await readFiles() : new Map<string, Blob>();
  commit([
    ...(items ?? []),
    ...fresh(saved).flatMap((item) => {
      // The sample workspace used to be Acme. The id stays, for posts that use it.
      if (item.id === "sample-acme-logo-light.png") {
        const logo = sampleLibrary().find(({ name }) => name === "roboto-logo-light.png");
        return logo ? { ...item, name: logo.name, title: logo.title, alt: logo.alt, src: logo.src, thumb: logo.thumb, width: logo.width, height: logo.height } : item;
      }
      if (!item.local) return { ...item, src: here(item.src), thumb: here(item.thumb) };
      const file = files.get(item.id);
      if (!file) return [];
      const src = URL.createObjectURL(file);
      return { ...item, src, thumb: item.kind === "image" ? src : "" };
    }),
  ]);
}

let started = false;
/** Reads what's saved before anything can be written over it. */
function begin() {
  if (started) return;
  started = true;
  void start();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  begin();
  return () => {
    listeners.delete(listener);
  };
}

/** Undefined while the library loads. */
export const useMedia = () => useSyncExternalStore(subscribe, () => items, () => undefined);

/** One file by its id, for a post that uses it. Deleted files still resolve, so posts keep showing them. */
export const useMediaItem = (id: string | null) => useMedia()?.find((item) => item.id === id);

/** What's in Trash, latest first. Undefined while the library loads. */
export function useTrashedMedia() {
  return useMedia()
    ?.filter((item) => item.deleted)
    .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
}

export function moveToTrash(ids: string[]) {
  const deletedAt = Date.now();
  commit((items ?? []).map((item) => (ids.includes(item.id) ? { ...item, deleted: true, deletedAt } : item)));
}

/** Puts files back where they were in the library. */
export function restore(ids: string[]) {
  commit((items ?? []).map((item) => (ids.includes(item.id) ? { ...item, deleted: undefined, deletedAt: undefined } : item)));
}

export function update(id: string, change: Partial<MediaItem>) {
  commit((items ?? []).map((item) => (item.id === id ? { ...item, ...change } : item)));
}

export function dismiss(ids: string[]) {
  void dropFiles(ids);
  commit((items ?? []).filter((item) => !ids.includes(item.id)));
}

export const setConnection = (next: typeof connection) => {
  connection = next;
};

export const reset = (empty: boolean) => commit(empty ? [] : sampleLibrary());

const find = (id: string) => items?.find((item) => item.id === id);

/** Alt text still needs a person. Videos aren't read as images, so they never do. */
export const needsAlt = (item: MediaItem) =>
  item.kind === "image" && !item.upload && !item.decorative && !item.alt.trim();

export const limits = "JPG, PNG, WebP, GIF, HEIC or MP4. Max 100 MB, and 10 minutes for video.";

function problemWith({ name, type, size, duration = 0 }: Incoming) {
  const known = /^image\/(png|jpeg|webp|gif|avif|heic|heif)$|^video\/mp4$/;
  if (!known.test(type) && !/\.hei[cf]$/i.test(name)) {
    const ending = name.includes(".") ? name.split(".").pop()!.toUpperCase() : "This kind of file";
    return type.startsWith("video/") ? `${ending} won’t work. Save the video as MP4.` : `${ending} won’t work. Try a PNG or JPG.`;
  }
  if (size > 100 * 1024 * 1024) return `${Math.round(size / 1024 / 1024)} MB is too big. The limit is 100 MB.`;
  if (duration > 600) return `${Math.round(duration / 60)} minutes is too long. The limit is 10.`;
}

const tidy = (name: string) => {
  const base = name.replace(/\.[^.]+$/, "");
  if (/^(img|dsc|pxl)[_-]?\d+/i.test(base)) return base;
  const words = base.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
export { tidy as titleFrom };

export function add(files: Incoming[]) {
  begin();
  const now = Date.now();
  const added = files.map((file, index): MediaItem => {
    const id = crypto.randomUUID();
    const reason = file.refuse ?? problemWith(file);
    if (file.blob && !reason) void saveFile(id, file.blob);
    pending.set(id, { suggestion: file.suggestion, drops: file.drops });
    return {
      id,
      kind: file.type.startsWith("video/") ? "video" : "image",
      name: file.name,
      title: tidy(file.name),
      alt: "",
      decorative: false,
      caption: "",
      src: file.src ?? "",
      thumb: file.thumb ?? "",
      width: file.width ?? 0,
      height: file.height ?? 0,
      size: file.size,
      duration: file.duration,
      by: "You",
      at: now - index,
      local: Boolean(file.blob),
      upload: reason ? { status: "refused", reason } : { status: "waiting", progress: 0 },
    };
  });
  commit([...added, ...(items ?? [])]);
  next();
  return added.map((item) => item.id);
}

/**
 * Files dropped or pasted into a post. Each one joins the library and gives back its id straight away,
 * so the post can show it uploading. One that can't be used gives back the reason, and stays out of the library.
 */
export function addDropped(files: File[], accept: "all" | "image" | "video" = "all"): ({ id: string; kind: MediaItem["kind"] } | { problem: string })[] {
  return files.map((file) => {
    const kind = file.type.startsWith("video/") ? "video" : "image";
    const problem = problemWith(file);
    if (problem) return { problem: `${file.name}: ${problem}` };
    if (accept !== "all" && kind !== accept) return { problem: `${file.name}: ${accept === "image" ? "Only images can go here." : "Only videos can go here."}` };
    const src = URL.createObjectURL(file);
    const [id] = add([{ name: file.name, type: file.type, size: file.size, blob: file, src, thumb: kind === "image" ? src : "" }]);
    // Its size and length take a moment to read.
    void readFile(file).then(({ width = 0, height = 0, duration }) => {
      const reason = problemWith({ name: file.name, type: file.type, size: file.size, duration });
      if (reason) void dropFiles([id]);
      update(id, { width, height, duration, ...(reason && { aside: true, upload: { status: "refused", reason } }) });
    });
    return { id, kind };
  });
}

export function retry(id: string) {
  const upload = find(id)?.upload;
  // Carries on from where it stopped.
  update(id, { upload: { status: "waiting", progress: upload && "progress" in upload ? upload.progress : 0 } });
  next();
}

/** Three files travel at once and the rest wait their turn. */
function next() {
  const all = items ?? [];
  const moving = all.filter((item) => item.upload?.status === "uploading").length;
  // The oldest in the queue is the last in the list, so the first file dropped goes first.
  const waiting = all.filter((item) => item.upload?.status === "waiting");
  for (const item of waiting.slice(0, Math.max(0, 3 - moving))) send(item.id);
}

function send(id: string) {
  const waiting = find(id)?.upload;
  let progress = waiting && "progress" in waiting ? waiting.progress : 0;
  // Where this try gives up, if it's going to.
  const stop = progress + (1 - progress) * 0.55;
  update(id, { upload: { status: "uploading", progress } });
  const seconds = Math.min(5, 1.4 + (find(id)?.size ?? 0) / (4 * 1024 * 1024));
  const drops = pending.get(id)?.drops;
  const timer = setInterval(() => {
    // Cancelled, or found to be too long once we could look inside.
    if (find(id)?.upload?.status !== "uploading") {
      clearInterval(timer);
      return next();
    }
    progress = Math.min(1, progress + (0.12 / seconds) * (0.4 + Math.random() * 1.2));
    if ((drops || connection === "failing") && progress > stop) {
      clearInterval(timer);
      pending.set(id, { ...pending.get(id), drops: false });
      update(id, { upload: { status: "failed", reason: "The connection dropped", progress } });
      return next();
    }
    if (progress < 1) return update(id, { upload: { status: "uploading", progress } });
    clearInterval(timer);
    update(id, { upload: undefined });
    if (find(id)?.kind === "image" && pending.get(id)?.suggestion) suggest(id);
    next();
  }, 120);
}

/** Only sample files have a suggestion ready. We don't make one up for a file nobody has looked at. */
const written = new Map(sampleLibrary().map((item) => [item.name, item.suggestion || item.alt]));
export const canSuggest = (item: MediaItem) =>
  item.kind === "image" && Boolean(pending.get(item.id)?.suggestion || (!item.local && written.get(item.name)));

/** What it would say about a picture, if it knows it. */
export const suggestionFor = (item: MediaItem) => pending.get(item.id)?.suggestion || (item.local ? undefined : written.get(item.name));

export function suggest(id: string) {
  const item = find(id);
  if (!item) return;
  update(id, { suggesting: true });
  setTimeout(() => {
    const now = find(id);
    if (!now) return;
    // Something typed in the meantime wins.
    const suggestion = now.alt ? undefined : pending.get(id)?.suggestion || written.get(now.name);
    update(id, { suggesting: false, suggestion });
  }, 1400);
}
