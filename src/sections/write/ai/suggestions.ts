import { Extension, type Editor, type JSONContent } from "@tiptap/react";
import { closeHistory } from "@tiptap/pm/history";
import { Fragment, type Node } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { getState } from "../store";
import { uniqueSlug } from "../url";
import type { Edit, Range } from "./edits";

type Past = { how: "keep" | "discard"; before: Node; after: Node; edits: Edit[]; current?: string };
type Review = {
  edits: Edit[];
  /** The one being looked at, when they're taken one at a time. */
  current?: string;
  leaving?: { ids: string[]; how: Past["how"] };
  /** Paragraphs the light passes over while it reads. */
  reading: number[];
  /** Words just kept, while their colour fades. */
  settling: Range[];
  /** So a choice can be taken back, suggestion and all. */
  past: Past[];
};
type Change = { drop?: string[]; set?: Partial<Review>; choice?: Omit<Past, "after"> };

const key = new PluginKey<Review>("aiSuggestions");
const nothing: Review = { edits: [], reading: [], settling: [], past: [] };
const reviewIn = (state: EditorState) => key.getState(state) ?? nothing;

export const editsIn = (state: EditorState) => reviewIn(state).edits;
export const currentIn = (state: EditorState) => reviewIn(state).current;
/** What was decided, once it all has been. */
export function outcomeIn(state: EditorState) {
  const { past, edits } = reviewIn(state);
  const total = past[0]?.edits.length ?? 0;
  const kept = past.reduce((sum, { how, edits: had }, index) => sum + (how === "keep" ? had.length - (past[index + 1]?.edits ?? edits).length : 0), 0);
  return kept === 0 ? "Discarded" : kept === total ? "Kept" : `Kept ${kept} of ${total}`;
}
/** Only while nothing has been written since, or undo would take that instead. */
export const canTakeBack = (state: EditorState) => !!reviewIn(state).past.at(-1)?.after.eq(state.doc);

/** Moves a suggestion along with the text around it, and lets go of it if its own words changed. */
function follow(edit: Edit, map: (pos: number, side: number) => number, doc: Node): Edit[] {
  const [from, to] = [map(edit.from, 1), map(edit.to, -1)];
  if (to < from || to > doc.content.size) return [];
  if (doc.textBetween(from, to) !== edit.was) return [];
  return [{ ...edit, from, to, hunks: edit.hunks?.map((one) => ({ ...one, from: map(one.from, 1), to: map(one.to, one.from === one.to ? 1 : -1) })) }];
}

/** Words arrive in reading order, so you can read along. */
function draw(blocks: JSONContent[]) {
  let count = 0;
  return blocks.map((block) => {
    const element = document.createElement(block.type === "heading" ? `h${block.attrs?.level ?? 2}` : "p");
    const text = block.content?.[0]?.text;
    if (!text) element.textContent = "\u00a0";
    else
      for (const part of text.split(/(\s+)/)) {
        const word = document.createElement("span");
        word.textContent = part;
        word.className = "ai-word";
        word.style.animationDelay = `${Math.min(count++ * 14, 1100)}ms`;
        element.append(word);
      }
    return element;
  });
}

/** Shows suggestions over the post without changing it, so nothing is saved or published by accident. */
export const Suggestions = Extension.create({
  name: "aiSuggestions",
  addProseMirrorPlugins: () => [
    new Plugin<Review>({
      key,
      state: {
        init: () => nothing,
        apply(tr, now) {
          const change: Change = tr.getMeta(key) ?? {};
          let next = now;
          if (change.drop) next = { ...next, edits: next.edits.filter((edit) => !change.drop?.includes(edit.id)), leaving: undefined };
          if (tr.docChanged) {
            const map = (pos: number, side = 1) => tr.mapping.map(pos, side);
            next = {
              ...next,
              edits: next.edits.flatMap((edit) => follow(edit, map, tr.doc)),
              reading: next.reading.map((pos) => map(pos)),
              settling: next.settling.map(({ from, to }) => ({ from: map(from), to: map(to, -1) })).filter(({ from, to }) => to > from),
            };
            // Undoing a change that was kept brings back the suggestion.
            const last = now.past.at(-1);
            if (!change.choice && last?.how === "keep" && last.before.eq(tr.doc))
              next = { ...next, edits: last.edits, current: last.current, settling: [], past: now.past.slice(0, -1) };
          }
          if (change.choice) next = { ...next, past: [...next.past, { ...change.choice, after: tr.doc }].slice(-20) };
          if (change.set) next = { ...next, ...change.set };
          // Moves on to the next one, and back to the start from the last.
          if (next.current && !next.edits.some((edit) => edit.id === next.current)) {
            const at = now.edits.findIndex((edit) => edit.id === next.current);
            const after = now.edits.slice(at + 1).find((edit) => next.edits.some((left) => left.id === edit.id));
            next = { ...next, current: after?.id ?? next.edits[0]?.id };
          }
          return next;
        },
      },
      props: {
        decorations(state) {
          const { edits, current, leaving, reading, settling } = reviewIn(state);
          const shown: Decoration[] = [];
          reading.forEach((pos, index) => {
            const node = state.doc.nodeAt(pos);
            if (node) shown.push(Decoration.node(pos, pos + node.nodeSize, { class: "ai-reading", style: `animation-delay:${Math.min(index * 110, 900)}ms` }));
          });
          for (const { from, to } of settling) shown.push(Decoration.inline(from, to, { class: "ai-settle" }));
          for (const edit of edits) {
            const start = Math.min(edit.order * 140, 700);
            const marks: Record<string, string> = { "data-edit": edit.id };
            if (edit.id === current) marks["data-current"] = "";
            if (leaving?.ids.includes(edit.id)) marks["data-leaving"] = leaving.how;
            if (edit.hunks) {
              shown.push(Decoration.node(edit.from - 1, edit.to + 1, marks));
              edit.hunks.forEach((one, n) => {
                if (one.to > one.from) shown.push(Decoration.inline(one.from, one.to, { class: "ai-remove", style: `animation-delay:${start}ms` }));
                const add = () => {
                  const element = document.createElement(one.text ? "ins" : "span");
                  element.className = one.text ? "ai-add" : "ai-cut";
                  // The new words wait for the old ones to be crossed out.
                  element.style.animationDelay = `${start + 180}ms`;
                  element.textContent = one.text;
                  return element;
                };
                shown.push(Decoration.widget(one.to, add, { key: `${edit.id}-${n}`, side: 1, ignoreSelection: true }));
              });
            }
            if (edit.blocks) {
              const blocks = edit.blocks;
              if (edit.to > edit.from) shown.push(Decoration.node(edit.from, edit.to, { class: "ai-replaced" }));
              const add = () => {
                const element = document.createElement("div");
                element.className = "ai-block";
                element.dataset.edit = edit.id;
                element.contentEditable = "false";
                if (edit.title) {
                  const title = document.createElement("p");
                  title.className = "ai-title";
                  title.textContent = `Title: ${edit.title}`;
                  element.append(title);
                }
                element.append(...draw(blocks));
                return element;
              };
              shown.push(Decoration.widget(edit.to, add, { key: edit.id, side: 1, ignoreSelection: true }));
            }
          }
          return DecorationSet.create(state.doc, shown);
        },
      },
    }),
  ],
});

const change = (editor: Editor, next: Change) => editor.view.dispatch(editor.state.tr.setMeta(key, next));
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const read = (editor: Editor, paragraphs: number[]) => change(editor, { set: { reading: paragraphs } });
export const look = (editor: Editor, current?: string) => change(editor, { set: { current } });

/** Lets the text below glide to its new place, instead of jumping when lines come and go. */
function glide(editor: Editor, act: () => void) {
  const { dom } = editor.view;
  if (still()) return act();
  const before = new Map([...dom.children].map((child) => [child, child.getBoundingClientRect().top]));
  act();
  const frame = dom.closest<HTMLElement>("[data-floats]");
  let moved = false;
  for (const child of dom.children) {
    const was = before.get(child);
    const by = was === undefined ? 0 : was - child.getBoundingClientRect().top;
    if (!by || Math.abs(by) > 600) continue;
    moved = true;
    child.animate({ transform: [`translateY(${by}px)`, "none"] }, { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
  if (!moved || !frame) return;
  // What floats beside the text goes with it.
  frame.dataset.gliding = "";
  setTimeout(() => delete frame.dataset.gliding, 260);
}

export function suggest(editor: Editor, edits: Edit[], oneAtATime: boolean) {
  glide(editor, () => change(editor, { set: { edits, current: oneAtATime ? edits[0]?.id : undefined, leaving: undefined, reading: [], past: [] } }));
}

export const clear = (editor: Editor) => glide(editor, () => change(editor, { set: { edits: [], current: undefined, leaving: undefined } }));

/** The words leave first, then the space they took closes. */
export function choose(editor: Editor, ids: string[], how: Past["how"]) {
  if (!ids.length || reviewIn(editor.state).leaving) return;
  const finish = () => !editor.isDestroyed && glide(editor, () => (how === "keep" ? keep(editor, ids) : discard(editor, ids)));
  if (still()) return finish();
  change(editor, { set: { leaving: { ids, how } } });
  for (const id of ids) editor.view.dom.querySelector<HTMLElement>(`.ai-block[data-edit="${id}"]`)?.setAttribute("data-leaving", how);
  setTimeout(finish, 180);
}

function discard(editor: Editor, ids: string[]) {
  const { edits, current } = reviewIn(editor.state);
  change(editor, { drop: ids, choice: { how: "discard", before: editor.state.doc, edits, current } });
}

/** All in one step, so one undo takes it all back. */
function keep(editor: Editor, ids: string[]) {
  const { state } = editor;
  const { edits: all, current } = reviewIn(state);
  const edits = all.filter((edit) => ids.includes(edit.id)).sort((a, b) => b.from - a.from);
  if (!edits.length) return change(editor, { drop: ids });
  const tr = closeHistory(state.tr);
  const added: { at: number; size: number; step: number }[] = [];
  const note = (at: number, size: number) => size && added.push({ at, size, step: tr.steps.length });
  // From the end backwards, so earlier positions still hold.
  for (const edit of edits) {
    for (const one of [...(edit.hunks ?? [])].reverse()) {
      if (one.text) tr.insertText(one.text, one.from, one.to);
      else tr.delete(one.from, one.to);
      note(one.from, one.text.length);
    }
    if (edit.blocks) {
      const nodes = Fragment.from(edit.blocks.map((block) => state.schema.nodeFromJSON(block)));
      tr.replaceWith(edit.from, edit.to, nodes);
      note(edit.from, nodes.size);
    }
    if (edit.title) {
      tr.setDocAttribute("title", edit.title);
      if (!state.doc.attrs.slugTouched && !getState().published) tr.setDocAttribute("slug", uniqueSlug(edit.title));
    }
  }
  const settling = added.map(({ at, size, step }) => {
    const from = tr.mapping.slice(step).map(at, 1);
    return { from, to: from + size };
  });
  const place = edits.map((edit) => edit.blocks && placeToWrite(tr.doc, edit.from, edit.blocks)).find(Boolean);
  if (place) tr.setSelection(TextSelection.create(tr.doc, place.from, place.to)).scrollIntoView();
  tr.setMeta(key, { drop: ids, choice: { how: "keep", before: state.doc, edits: all, current }, set: { settling } } satisfies Change);
  editor.view.dispatch(tr);
  if (place) editor.view.focus();
  setTimeout(() => !editor.isDestroyed && change(editor, { set: { settling: [] } }), 1000);
}

/** A [blank] only you can fill in, or the first empty line of an outline. */
function placeToWrite(doc: Node, from: number, blocks: JSONContent[]): Range | undefined {
  let found: Range | undefined;
  let pos = from;
  for (const _ of blocks) {
    const node = doc.nodeAt(pos);
    if (!node || found) break;
    const blank = /\[[^\]]+\]/.exec(node.textContent);
    if (blank) found = { from: pos + 1 + blank.index, to: pos + 1 + blank.index + blank[0].length };
    else if (!node.content.size) found = { from: pos + 1, to: pos + 1 };
    pos += node.nodeSize;
  }
  return found;
}

/** Takes back the last choice, and shows the suggestion again. */
export function takeBack(editor: Editor) {
  const { past } = reviewIn(editor.state);
  const last = past.at(-1);
  if (!last || !canTakeBack(editor.state)) return;
  glide(editor, () => {
    if (last.how === "keep") editor.commands.undo();
    else change(editor, { set: { edits: last.edits, current: last.current, past: past.slice(0, -1) } });
  });
}
