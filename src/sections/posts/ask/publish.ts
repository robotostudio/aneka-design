import { workspace } from "@/lib/workspace";
import { publishedAs } from "@/sections/write/store";
import { copyKey, letGo } from "../start-post";
import { setMaking, update, type Post } from "../store";

export const urlOf = (post: Post) => `${workspace.domain}/blog/${post.slug}`;
export const canPublish = (post: Post) => !post.trashed && (post.status === "draft" || Boolean(post.edited));

/** Enough to put a post back the way it was. */
export type Before = { post: Post; kept: string | null };

export function goLive(post: Post): Before {
  letGo();
  const kept = localStorage.getItem(copyKey(post.id));
  if (kept) {
    try {
      const copy = JSON.parse(kept);
      localStorage.setItem(copyKey(post.id), JSON.stringify({ ...copy, published: publishedAs(copy.post, copy.published) }));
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
  if (kept) localStorage.setItem(copyKey(post.id), kept);
  setMaking({ id: post.id, stage: "landed", kind: "show", was: now });
  update([post.id], { status: post.status, edited: post.edited });
}
