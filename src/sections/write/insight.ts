import type { Node } from "@tiptap/pm/model";

/**
 * What Profound would know about a topic, faked with sample numbers. The checks
 * are real: they read the post, so writing the missing part clears the mark.
 */
type Topic = {
  id: string;
  /** The post is about this. */
  about: RegExp;
  /** The section it belongs beside, best match first. */
  near: RegExp[];
  /** Words that mean it's already covered. */
  covers: RegExp;
  /** What people ask AI. It's also the heading we add, because answers quote posts that ask it too. */
  question: string;
  subject: string;
  /** How many of the 20 answers we looked at cover it. */
  answers: number;
  prompt: string;
  /** What AI drafts. A [blank] is a fact only the writer has. */
  answer: string;
};

const topics: Topic[] = [
  {
    id: "yearly",
    about: /\bpric(e|es|ing)\b/i,
    near: [/\bplans? includes?\b|\bplans\b/i, /\bplan\b|\bpric(e|es|ing)\b/i],
    covers: /\b(yearly|annual(ly)?|per year)\b/i,
    question: "Is it cheaper to pay yearly?",
    subject: "team pricing",
    answers: 14,
    prompt: "Say what changes if a team pays yearly",
    answer: "Yes. Paying yearly saves you [how much] on every plan. You can still move up at any time, and we’ll only charge the difference.",
  },
  {
    id: "redirects",
    about: /\bmigrat(e|es|ing|ion)\b/i,
    near: [/\bmigrat|\bmov(e|ing)\b|\bswitch/i],
    covers: /\bredirect(s|ed|ing)?\b/i,
    question: "What happens to my old links?",
    subject: "moving a site",
    answers: 17,
    prompt: "Say how old URLs get to the new ones",
    answer: "They keep working. Each old URL gets a redirect to its new page, so links people have saved or shared still open.",
  },
];

export type Insight = Pick<Topic, "id" | "question" | "subject" | "answers" | "prompt" | "answer"> & {
  state: "gap" | "started" | "covered";
  /** The heading the note sits beside. */
  beside: number;
  /** Where the new section would go. */
  at: number;
};

export function findInsight(doc: Node): Insight | null {
  const title: string = doc.attrs.title;
  const blocks: { node: Node; pos: number }[] = [];
  doc.forEach((node, pos) => blocks.push({ node, pos }));
  const headings = blocks.filter(({ node }) => node.type.name === "heading");
  if (!headings.length || doc.textContent.split(/\s+/).length < 40) return null;

  for (const { about, near, covers, ...topic } of topics) {
    if (!about.test(`${title} ${headings.map(({ node }) => node.textContent).join(" ")}`)) continue;
    // A heading alone doesn't answer anything, and neither does a [blank], so only finished sentences count.
    let covered = false;
    doc.descendants((node, _, parent) => {
      if (node.isTextblock && node.type.name !== "heading" && parent?.type.name !== "tableHeader")
        covered ||= covers.test(node.textContent) && !/\[[^\]]+\]/.test(node.textContent) && node.textContent.trim().split(/\s+/).length > 5;
    });
    const added = headings.find(({ node }) => node.textContent === topic.question);
    const anchor =
      added ??
      near.flatMap((match) => headings.find(({ node }) => match.test(node.textContent)) ?? [])[0];
    if (!anchor) continue;
    const next = headings.find(({ pos }) => pos > anchor.pos);
    return {
      ...topic,
      state: covered ? "covered" : added ? "started" : "gap",
      beside: anchor.pos,
      at: next?.pos ?? doc.content.size,
    };
  }
  return null;
}

/** What to write, shown in the empty paragraph under a heading we added. */
export const promptAfter = (heading: string | undefined) =>
  topics.find((topic) => topic.question === heading)?.prompt;
