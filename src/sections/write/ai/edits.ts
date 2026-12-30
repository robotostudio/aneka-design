import type { JSONContent } from "@tiptap/react";
import type { Node } from "@tiptap/pm/model";
import { h, text as curly } from "../blocks";
import type { IconName } from "@/components/icon";
import { fold } from "@/sections/posts/format";
import { findInsight } from "../insight";
import { clarify, knownFor, shorten, spell } from "./phrases";

/** One change to the words, inside one paragraph. */
export type Hunk = { from: number; to: number; text: string };
/** A suggestion. The post doesn't change until it's kept. */
export type Edit = {
  id: string;
  /** Its place in the list, so they appear from the top down. */
  order: number;
  from: number;
  to: number;
  /** The words it was written for. If they change, it no longer applies. */
  was: string;
  hunks?: Hunk[];
  /** New paragraphs or headings, which take the place of an empty line. */
  blocks?: JSONContent[];
  /** Set along with the blocks, for a post that has no title yet. */
  title?: string;
};
export type Range = { from: number; to: number };
export type Answer = { text: string; edits?: Edit[]; titles?: string[]; help?: boolean };
export type Skill = {
  name: string;
  icon: IconName;
  about: string;
  ask: string;
  matches: RegExp;
  steps: string[];
  /** Works on a few selected words as well as the whole post. */
  selected?: boolean;
  /** Leaves it out of the lists when it has nothing to offer this post. */
  when?: (doc: Node) => boolean;
  run: (doc: Node, range: Range | undefined, ask: string, again: boolean) => Answer;
};

const newId = () => crypto.randomUUID();
const count = (value: string) => value.split(/\s+/).filter(Boolean).length;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The words that differ, so what stays the same stays still. */
function difference(before: string, after: string, start: number): Hunk[] {
  // Punctuation counts on its own, so "seats." and "seats before" share a word.
  const parts = (value: string) => value.split(/(\s+|[.,!?;:])/).filter(Boolean);
  const a = parts(before);
  const b = parts(after);
  const same = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const hunks: Hunk[] = [];
  let [i, j, at] = [0, 0, start];
  let open: Hunk | undefined;
  const hunk = () => (open ??= (hunks.push({ from: at, to: at, text: "" }), hunks[hunks.length - 1]));
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      open = undefined;
      at += a[i].length;
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && same[i + 1][j] >= same[i][j + 1])) {
      const now = hunk();
      now.to += a[i].length;
      at += a[i].length;
      i++;
    } else {
      hunk().text += b[j];
      j++;
    }
  }
  return tidy(joined(hunks, before, start), before, start);
}

/** Changes a word or two apart read as one phrase. Marked separately, they're confetti. */
function joined(hunks: Hunk[], before: string, start: number) {
  return hunks.reduce<Hunk[]>((all, next) => {
    const last = all.at(-1);
    const between = last && before.slice(last.to - start, next.from - start);
    if (!last || between === undefined || count(between) > 2) return [...all, next];
    return [...all.slice(0, -1), { from: last.from, to: next.to, text: last.text + between + next.text }];
  }, []);
}

/** Leaves out spaces and punctuation both sides share, so the marks hug the words. */
function tidy(hunks: Hunk[], before: string, start: number) {
  return hunks.map((hunk) => {
    let { from, to, text } = hunk;
    const at = (pos: number) => before[pos - start];
    while (to > from && text && at(to - 1) === text.at(-1) && /[\s.,]/.test(at(to - 1))) {
      to--;
      text = text.slice(0, -1);
    }
    while (to > from && text && at(from) === text[0] && /[\s.,]/.test(at(from))) {
      from++;
      text = text.slice(1);
    }
    return { from, to, text };
  });
}

/** Every paragraph the request covers. Headings, code and table cells keep their words, and so do quotes: they're someone else's. */
export function paragraphs(doc: Node, range?: Range) {
  const found: { node: Node; pos: number }[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === "table" || node.type.name === "codeBlock" || node.type.name === "blockquote") return false;
    if (node.type.name !== "paragraph" || !node.content.size) return;
    if (range && (pos + node.nodeSize <= range.from || pos >= range.to)) return;
    let onlyText = true;
    node.forEach((child) => (onlyText &&= child.isText));
    if (onlyText) found.push({ node, pos });
  });
  return found;
}

function rewrite(doc: Node, range: Range | undefined, change: (text: string) => string): Edit[] {
  return paragraphs(doc, range).flatMap(({ node, pos }) => {
    const was = node.textContent;
    const next = change(was).replaceAll("'", "’").replace(/\s+$/, "");
    if (next.replaceAll("’", "'") === was.replaceAll("’", "'").replace(/\s+$/, "")) return [];
    // Straight and curly apostrophes aren't a change worth showing.
    const hunks = difference(was.replaceAll("'", "’"), next, pos + 1);
    return [{ id: newId(), order: 0, from: pos + 1, to: pos + 1 + was.length, was, hunks }];
  }).map((edit, order) => ({ ...edit, order }));
}

/** Goes in the last empty line if there is one, and otherwise at the end. */
function addAtEnd(doc: Node, blocks: JSONContent[], title?: string): Edit {
  let to = doc.content.size;
  let last = doc.childCount - 1;
  while (last > 0 && isEmpty(doc.child(last)) && isEmpty(doc.child(last - 1))) to -= doc.child(last--).nodeSize;
  const empty = isEmpty(doc.child(last));
  return { id: newId(), order: 0, from: empty ? to - doc.child(last).nodeSize : to, to, was: "", blocks, title };
}
const isEmpty = (node: Node) => node.type.name === "paragraph" && !node.content.size;

const paragraph = (value: string): JSONContent => ({ type: "paragraph", content: [curly(value)] });

const titleAndStart = (doc: Node) => `${doc.attrs.title} ${doc.textContent.slice(0, 400)}`;
function endingFor(doc: Node) {
  const ending = knownFor(doc.attrs.title)?.ending;
  return ending && !doc.textContent.replaceAll("’", "'").includes(ending[0].slice(0, 40)) ? ending : undefined;
}

/** Drafts the section the content gap chip is about. What only you know is left as a [blank]. */
export const answerGap: Skill = {
  name: "answer",
  icon: "answer-engine-insights",
  about: "Cover a content gap",
  ask: "Answer the content gap",
  matches: /\bgap\b|\bpeople ask\b/i,
  steps: ["Reading your post", "Writing an answer"],
  when: (doc) => findInsight(doc)?.state === "gap",
  run(doc) {
    const gap = findInsight(doc);
    if (gap?.state !== "gap") return { text: "No content gaps in this post." };
    const blocks = [h(3, gap.question), paragraph(gap.answer)];
    return { text: "An answer to check", edits: [{ id: newId(), order: 0, from: gap.at, to: gap.at, was: "", blocks }] };
  },
};

export const skills: Skill[] = [
  answerGap,
  {
    name: "shorten",
    icon: "strikethrough",
    selected: true,
    about: "Say it in fewer words",
    ask: "Make this shorter",
    matches: /\bshort|\btrim|\bconcise|\bcut\b|\btight/i,
    steps: ["Reading", "Finding what can go"],
    run(doc, range, _, again) {
      const edits = rewrite(doc, range, (text) => shorten(text, again));
      const saved = edits.reduce(
        (sum, { hunks = [] }) => sum + hunks.reduce((all, one) => all + count(doc.textBetween(one.from, one.to)) - count(one.text), 0),
        0,
      );
      return edits.length ? { text: `${plural(saved, "word")} shorter`, edits } : { text: "This is already short. I’d leave it." };
    },
  },
  {
    name: "clearer",
    icon: "text",
    selected: true,
    about: "Use plainer words",
    ask: "Make this clearer",
    matches: /\bclear|\bsimpl|\bplain|\beas(y|ier)\b|\brewrite|\brephrase/i,
    steps: ["Reading", "Looking for simpler ways to say it"],
    run(doc, range) {
      const edits = rewrite(doc, range, clarify);
      return edits.length ? { text: "Plainer in a few places", edits } : { text: "This already reads clearly. I’d leave it." };
    },
  },
  {
    name: "spelling",
    icon: "check-circle",
    selected: true,
    about: "Fix typos and spacing",
    ask: "Fix the spelling",
    matches: /\bspell|\btypo|\bgrammar|\bproof|\bmistake/i,
    steps: ["Checking every word"],
    run(doc, range) {
      const edits = rewrite(doc, range, spell);
      return edits.length ? { text: "Spelling and spacing", edits } : { text: "No typos found." };
    },
  },
  {
    name: "ending",
    icon: "pencil",
    about: "Write the last paragraph",
    ask: "Write the ending",
    matches: /\bending\b|\bconclu|\bfinish|\bwrap.?up|\blast paragraph/i,
    steps: ["Reading your post", "Writing an ending"],
    when: (doc) => !!endingFor(doc),
    run(doc) {
      const ending = endingFor(doc);
      if (!ending) return knownFor(doc.attrs.title) ? { text: "It already has an ending." } : unsure;
      return { text: "An ending, from what you wrote", edits: [addAtEnd(doc, ending.map(paragraph))] };
    },
  },
  {
    name: "titles",
    icon: "heading-1",
    about: "Suggest three titles",
    ask: "Suggest a better title",
    matches: /\btitle|\bheadline/i,
    steps: ["Reading your post", "Trying a few titles"],
    when: (doc) => !!knownFor(titleAndStart(doc)),
    run(doc) {
      const titles = knownFor(titleAndStart(doc))?.titles.filter((title) => title !== doc.attrs.title);
      return titles?.length ? { text: "Pick one, or keep yours", titles } : unsure;
    },
  },
  {
    name: "outline",
    icon: "list",
    about: "Headings to write under",
    ask: "Outline a post about ",
    matches: /\boutline|\bwrite (me )?(a|an) (post|article|guide)|\bdraft (a|an)\b/i,
    steps: ["Thinking about what readers ask", "Setting out the headings"],
    run(doc, _, ask) {
      const topic = (/\b(?:about|on)\s+(.+)$/i.exec(ask)?.[1] ?? ask).trim().replace(/[.?!]+$/, "");
      const title = doc.attrs.title.trim() ? undefined : topic.charAt(0).toUpperCase() + topic.slice(1);
      const empty = { type: "paragraph" };
      const blocks = ["The short answer", "How it works", "What to do first", "Questions people ask"].flatMap((heading) => [h(2, heading), empty]);
      return { text: "An outline to write under", edits: [addAtEnd(doc, blocks, title)] };
    },
  },
];

const unsure: Answer = { text: "I only know a few things in this prototype. Try one:", help: true };

export function understand(ask: string, blank: boolean): Skill | undefined {
  const outline = skills[skills.length - 1];
  // On a blank page there's nothing to change, so whatever you type is what to write about.
  if (blank) return outline;
  return skills.find((skill) => skill.matches.test(ask));
}
export { unsure };

/** The skills that would do something here. */
export const offeredFor = (doc: Node, blank: boolean, selection: boolean) =>
  skills.filter((skill) =>
    blank ? skill.name === "outline" : skill.name !== "outline" && (!selection || skill.selected) && (!skill.when || skill.when(doc)),
  );

/** Most useful first: what's missing, then what could be better. */
const order = ["answer", "ending", "clearer", "shorten", "titles", "spelling"];
// Short enough to read whole in the field.
const topics = ["moving to a new site", "writing a good first draft", "what we learned this year"];
export function ideasFor(offered: Skill[], blank: boolean) {
  if (blank) return topics.map((topic) => `Outline a post about ${topic}`);
  return offered.toSorted((a, b) => order.indexOf(a.name) - order.indexOf(b.name)).map((skill) => skill.ask);
}

/** What could finish the words so far, the same way Posts does it. */
export function completeFrom(text: string, ideas: string[]): { text: string; match?: [number, number] }[] {
  const typed = fold(text.trim());
  if (!typed) return ideas.slice(0, 3).map((one) => ({ text: one }));
  return ideas
    .map((one) => ({ text: one, at: fold(one).indexOf(typed) }))
    .filter(({ text: one, at }) => fold(one) !== typed && (at === 0 || (at > 0 && typed.length > 2)))
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0))
    .slice(0, 4)
    .map(({ text: one, at }) => ({ text: one, match: [at, at + typed.length] }));
}
