import { useSyncExternalStore } from "react";

/** Image files stay out of the post itself, so saving on each key press is quick. */
type Upload = { progress: number; src?: string };

const uploads = new Map<string, Upload>();
const listeners = new Set<() => void>();
const keyFor = (id: string) => `aneka-write-image-${id}`;

function put(id: string, upload: Upload) {
  uploads.set(id, upload);
  for (const listener of listeners) listener();
}

function read(id: string | null) {
  if (!id) return;
  if (!uploads.has(id)) {
    const src = localStorage.getItem(keyFor(id));
    if (src) uploads.set(id, { progress: 1, src });
  }
  return uploads.get(id);
}

export function useUpload(id: string | null) {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => read(id),
    () => undefined,
  );
}

async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1440 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.82);
}

const limit = 100 * 1024 * 1024;

/** Returns why a file can't be used, in words to show. */
export function problemWith(file: File) {
  if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type))
    return `${file.name} isn't an image we can use. Try a PNG, JPG, WebP or GIF.`;
  if (file.size > limit) return `${file.name} is over 100 MB. Try a smaller one.`;
}

/** Starts a fake upload and gives back its id straight away. */
export function upload(file: File, onFail: (reason: string) => void) {
  const id = crypto.randomUUID();
  put(id, { progress: 0 });
  const ready = shrink(file);
  ready.catch(() => {});
  let progress = 0;
  const timer = setInterval(async () => {
    progress = Math.min(1, progress + 0.08 + Math.random() * 0.12);
    if (progress < 1) return put(id, { progress });
    clearInterval(timer);
    try {
      const src = await ready;
      put(id, { progress: 1, src });
      try {
        localStorage.setItem(keyFor(id), src);
      } catch {
        // Too big for the browser's storage. It shows until the tab closes.
      }
    } catch {
      uploads.delete(id);
      put(id, { progress: 1 });
      onFail(`${file.name} couldn't be read. Try another copy of it.`);
    }
  }, 110);
  return id;
}
