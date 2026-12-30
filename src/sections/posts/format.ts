import type { Post, View } from "./store";

export function ago(time: number) {
  const minutes = Math.floor((Date.now() - time) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  const days = Math.floor(minutes / 60 / 24);
  if (days < 30) return `${days}d ago`;
  const date = new Date(time);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year });
}

export const nameOf = (post: Post) => post.title || "Untitled post";
/** A post's name inside a sentence. Long ones lose their middle, so both ends still tell them apart. */
export function named({ title }: Pick<Post, "title">) {
  if (!title) return "Untitled post";
  return `“${title.length > 32 ? `${title.slice(0, 18).trim()}…${title.slice(-11).trim()}` : title}”`;
}
export const statusName = { draft: "Draft", published: "Published" };

export const writeHref = "/write";
export const linkTo = (post: Pick<Post, "id">) => `${writeHref}?post=${post.id}`;

/** A title as the end of a URL. */
export const slugFor = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .split(/[\s-]+/)
    .slice(0, 8)
    .join("-");

/** Ignores case and accents, for searching. */
export const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The part of the URL a search matched, when the title doesn't show why the post is here. */
export function foundInUrl(post: Post, query: string) {
  const find = fold(query.trim());
  if (!find || fold(post.title).includes(find)) return;
  const url = `/blog/${post.slug}`;
  const at = url.indexOf(find);
  if (at < 0) return;
  return { before: url.slice(0, at), match: url.slice(at, at + find.length), after: url.slice(at + find.length) };
}

export function select(posts: Post[], view: View) {
  const find = fold(view.query.trim());
  const shown = posts.filter(
    (post) =>
      !post.trashed &&
      (view.tab === "all" || post.status === view.tab) &&
      (view.pill === "all" || (view.pill === "mine" ? post.by === "You" : post.starred)) &&
      (!view.by.length || view.by.includes(post.by)) &&
      (!view.category.length || view.category.includes(post.category ?? "")) &&
      (!find || fold(nameOf(post)).includes(find) || (post.slug && `/blog/${post.slug}`.includes(find))),
  );
  return shown.sort((a, b) => (view.sort === "title" ? nameOf(a).localeCompare(nameOf(b)) : b.at - a.at));
}
