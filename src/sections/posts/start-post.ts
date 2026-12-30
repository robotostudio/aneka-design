import { start } from "@/sections/write/store";
import { slugFor } from "./format";
import { add } from "./store";

/** Write keeps its own copy of a post once it's been edited there. */
export const copyKey = (id: string) => `aneka-write-post-${id}`;

/** Write also remembers the last post it had open. Letting go of it makes the next visit read the copy again. */
export const letGo = () => start("");

/** A new draft with its title, and any first words, ready to carry on in Write. */
export function startPost(title: string, words: string[] = []) {
  const id = crypto.randomUUID();
  const slug = slugFor(title);
  letGo();
  const content = words.length ? words.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) : [{ type: "paragraph" }];
  try {
    const post = { title, slug, slugTouched: false, body: { type: "doc", content } };
    localStorage.setItem(copyKey(id), JSON.stringify({ post, dirty: false, savedAt: Date.now() }));
  } catch {
    // Storage is full. The post still opens, with stand-in text.
  }
  add({ id, title, slug });
  return id;
}
