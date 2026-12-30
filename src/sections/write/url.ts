import { workspace } from "@/lib/workspace";

export const site = `${workspace.domain}/blog/`;

/** Another post, and the URL it has. */
export type Owner = { id: string; title: string; slug: string };

let others: Owner[] = [];
/** Told by the editor whenever the posts list changes. It leaves out the post being written. */
export const setOthers = (posts: Owner[]) => {
  others = posts;
};
export const ownerOf = (slug: string) => others.find((post) => post.slug === slug);

/** Pages the blog has already, such as its feed. */
const reserved = new Set(["feed", "rss", "page", "tag", "tags", "category", "author", "search"]);
export const isReserved = (slug: string) => reserved.has(slug);

/** Letters that don't lose an accent, because they aren't one. */
const letters: Record<string, string> = {
  ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i",
};

/**
 * While typing: a trailing dash has to survive, or you could never type the next word.
 * Every script is kept. A Japanese title makes a Japanese URL, which browsers and Google both read.
 */
export const slugInput = (text: string) =>
  text
    .toLowerCase()
    .replace(/[ßæœøłđðþı]/g, (letter) => letters[letter])
    .replace(/&/g, " and ")
    .replace(/%/g, " percent ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’‘ʼ]/g, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-/, "");

const longest = 75;

/** Shortened at the end of a word, never inside one. */
export function slugify(text: string) {
  const slug = slugInput(text).replace(/-$/, "");
  if (slug.length <= longest) return slug;
  const cut = slug.slice(0, longest + 1);
  const end = cut.lastIndexOf("-");
  return end > 20 ? cut.slice(0, end) : slug.slice(0, longest);
}

/** The nearest URL nobody has. */
export function freeSlug(slug: string) {
  if (!slug) return "";
  let next = isReserved(slug) ? `${slug}-post` : slug;
  for (let n = 2; ownerOf(next); n++) next = `${slug}-${n}`;
  return next;
}
export const uniqueSlug = (title: string) => freeSlug(slugify(title));

/** The last part of a pasted link, or undefined when it's only words. */
export function slugFromLink(text: string) {
  const value = text.trim();
  if (/\s/.test(value) || !/^(https?:\/\/|\/|[a-z0-9-]+(\.[a-z0-9-]+)+\/)/i.test(value)) return;
  const path = value.replace(/^https?:\/\//i, "").replace(/[?#].*$/, "");
  const parts = (path.startsWith("/") ? path : path.slice(path.indexOf("/") + 1 || path.length)).split("/");
  const last = parts.filter(Boolean).at(-1)?.replace(/\.(html?|php|aspx?)$/i, "") ?? "";
  try {
    return slugify(decodeURIComponent(last));
  } catch {
    return slugify(last);
  }
}

/** A link that's safe to follow, or undefined. */
export function safeLink(text: string) {
  const value = text.trim();
  if (!value || /\s/.test(value)) return;
  if (/^(https?:\/\/|mailto:|tel:)\S+/i.test(value)) return value;
  if (/^[^@:/]+@[^@:/]+\.[a-z]{2,}$/i.test(value)) return `mailto:${value}`;
  if (/^\+?[\d-]{7,}$/.test(value)) return `tel:${value}`;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(value)) return `https://${value}`;
}
