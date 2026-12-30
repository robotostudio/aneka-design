import { workspace } from "@/lib/workspace";
import type { MediaItem } from "./store";

export function size(bytes: number) {
  const mb = bytes / 1024 / 1024;
  return mb < 1 ? `${Math.max(1, Math.round(mb * 1024))} KB` : `${mb.toFixed(1)} MB`;
}

export function length(seconds: number) {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function ago(time: number) {
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)}h ago`;
  const days = Math.round(minutes / 60 / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(time).toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export const dimensions = ({ width, height }: MediaItem) => (width ? `${width} × ${height}` : "");

export const linkTo = ({ name }: MediaItem) => `https://media.${workspace.domain}/${encodeURIComponent(name)}`;

/** Where a search was found, when the title alone doesn't show it. */
export function foundIn(item: MediaItem, query: string) {
  const find = query.trim().toLowerCase();
  if (!find || item.title.toLowerCase().includes(find)) return;
  for (const text of [item.alt, item.caption, item.name]) {
    const at = text.toLowerCase().indexOf(find);
    if (at < 0) continue;
    // Starts a few words early, so the match stays in view on a narrow tile.
    const from = at < 14 ? 0 : text.indexOf(" ", at - 14) + 1 || at;
    return {
      before: `${from ? "…" : ""}${text.slice(from, at)}`,
      match: text.slice(at, at + find.length),
      after: text.slice(at + find.length),
    };
  }
}

export function matches(item: MediaItem, query: string) {
  const find = query.trim().toLowerCase();
  return !find || [item.title, item.name, item.alt, item.caption].some((text) => text.toLowerCase().includes(find));
}
