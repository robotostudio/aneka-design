import type { Incoming } from "./store";

/** Files from this computer, kept in the browser so they survive a refresh. */
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("aneka-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export async function saveFile(id: string, file: Blob) {
  try {
    const db = await open();
    db.transaction("files", "readwrite").objectStore("files").put(file, id);
  } catch {
    // No storage, so the file lasts until the tab closes.
  }
}

/** For files that were cancelled or refused, so they don't fill up the browser. */
export async function dropFiles(ids: string[]) {
  try {
    const store = (await open()).transaction("files", "readwrite").objectStore("files");
    for (const id of ids) store.delete(id);
  } catch {
    // Nothing was kept.
  }
}

export async function readFiles() {
  const files = new Map<string, Blob>();
  try {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const request = db.transaction("files").objectStore("files").openCursor();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return resolve();
        files.set(String(cursor.key), cursor.value as Blob);
        cursor.continue();
      };
    });
  } catch {
    // Reads as no files.
  }
  return files;
}

/** Looks inside a file for its size on screen and its length. */
export async function readFile(file: File): Promise<Incoming> {
  const base = { name: file.name, type: file.type, size: file.size, blob: file };
  const src = URL.createObjectURL(file);
  if (file.type.startsWith("image/")) {
    try {
      const bitmap = await createImageBitmap(file);
      const { width, height } = bitmap;
      bitmap.close();
      return { ...base, src, thumb: src, width, height };
    } catch {
      // HEIC, mostly. It uploads, and shows an icon where the browser can't draw it.
      return base;
    }
  }
  if (!file.type.startsWith("video/")) return base;
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () =>
      resolve({ ...base, src, width: video.videoWidth, height: video.videoHeight, duration: video.duration });
    video.onerror = () => resolve(base);
    video.src = src;
  });
}
