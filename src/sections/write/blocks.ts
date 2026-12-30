import type { JSONContent } from "@tiptap/react";

/** Short ways to write sample posts. */
export const text = (value: string) => ({ type: "text", text: value.replaceAll("'", "’") });
export const p = (value: string): JSONContent => ({
  type: "paragraph",
  // The editor refuses a post with an empty piece of text in it.
  ...(value && { content: [text(value)] }),
});
export const h = (level: 2 | 3, value: string): JSONContent => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});
const items = (values: string[]) => values.map((value) => ({ type: "listItem", content: [p(value)] }));
export const bullets = (...values: string[]): JSONContent => ({ type: "bulletList", content: items(values) });
export const steps = (...values: string[]): JSONContent => ({ type: "orderedList", content: items(values) });
export const quote = (value: string): JSONContent => ({ type: "blockquote", content: [p(value)] });
export const table = (...rows: string[][]): JSONContent => ({
  type: "table",
  content: rows.map((row, i) => ({
    type: "tableRow",
    content: row.map((value) => ({ type: i ? "tableCell" : "tableHeader", content: [p(value)] })),
  })),
});
