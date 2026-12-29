import { workspace } from "@/lib/workspace";
import { start } from "@/sections/write/store";
import { setMaking, update, type Post } from "../store";

export const urlOf = (post: Post) => `${workspace.domain}/blog/${post.slug}`;
export const canPublish = (post: Post) => !post.trashed && (post.status === "draft" || Boolean(post.edited));

/** Enough to put a post back the way it was. */
export type Before = { post: Post; kept: string | null };

/** Write keeps its own copy of a post once it's been edited there. */
const keyFor = (id: string) => `aneka-write-post-${id}`;

/** Write also remembers the last post it had open. Letting go of it makes the next visit read the copy again. */
const letGo = () => start("");

export function goLive(post: Post): Before {
  letGo();
  const kept = localStorage.getItem(keyFor(post.id));
  if (kept) {
    try {
      const copy = JSON.parse(kept);
      const { title, slug, body } = copy.post;
      localStorage.setItem(keyFor(post.id), JSON.stringify({ ...copy, published: { title, slug, body, at: Date.now() } }));
    } catch {
      // Write will start again from the list's version.
    }
  }
  setMaking({ id: post.id, stage: "landed", kind: "publish", was: post });
  // Its place in the list stays, since publishing isn't an edit.
  update([post.id], { status: "published", edited: false });
  return { post, kept };
}

export function undoLive({ post, kept }: Before, now: Post) {
  letGo();
  if (kept) localStorage.setItem(keyFor(post.id), kept);
  setMaking({ id: post.id, stage: "landed", kind: "show", was: now });
  update([post.id], { status: post.status, edited: post.edited });
}
