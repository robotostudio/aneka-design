import { Node, type Editor } from "@tiptap/react";
import { getState, type Post } from "./store";
import { uniqueSlug } from "./url";

/**
 * The title and URL are part of the document, not separate fields.
 * That gives the whole post one undo history.
 */
export const PostDocument = Node.create({
  name: "doc",
  topNode: true,
  content: "block+",
  addAttributes: () => ({
    title: { default: "" },
    slug: { default: "" },
    slugTouched: { default: false },
  }),
});

type Details = Omit<Post, "body">;

export const detailsOf = (editor: Editor) => editor.state.doc.attrs as Details;

let group = 0;
let last: { at: number; doc?: unknown } = { at: 0 };

function change(editor: Editor, details: Partial<Details>, typing = false) {
  const tr = editor.state.tr;
  for (const [name, value] of Object.entries(details)) tr.setDocAttribute(name, value);
  // Quick typing undoes in one go. The history only knows that for changes in the
  // text, unless they share a composition.
  if (!typing || Date.now() - last.at > 500 || last.doc !== editor.state.doc) group++;
  tr.setMeta("composition", `details-${group}`);
  editor.view.dispatch(tr);
  last = { at: Date.now(), doc: editor.state.doc };
}

export function setTitle(editor: Editor, title: string) {
  const { slugTouched, slug } = detailsOf(editor);
  // The URL follows the title until someone changes it, or the post is live.
  const follows = !slugTouched && !getState().published;
  change(editor, { title, slug: follows ? uniqueSlug(title) : slug }, true);
}

export function setSlug(editor: Editor, slug: string) {
  change(editor, { slug, slugTouched: slug !== uniqueSlug(detailsOf(editor).title) });
}

/** Undoes the last change wherever it was, and puts the cursor there. */
export function step(editor: Editor, direction: "undo" | "redo", focusTitle: () => void) {
  const before = detailsOf(editor);
  if (!editor.can()[direction]()) return;
  editor.commands[direction]();
  const { title, slug } = detailsOf(editor);
  if (title !== before.title) focusTitle();
  else if (slug === before.slug) editor.view.focus();
}

export function undoKey(event: { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) {
  if (!event.metaKey && !event.ctrlKey) return;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y") return "redo";
}
