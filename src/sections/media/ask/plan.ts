import { fold, nameOf } from "@/sections/posts/format";
import type { Post } from "@/sections/posts/store";
import { needsAlt, suggestionFor, type MediaItem } from "../store";

/** One picture to describe. `was` is its old name, when that was only a number from a camera. */
export type Draft = { id: string; title: string; was?: string; alt: string };
export type Cover = { id: string; why: string };
export type Reply =
  | { kind: "text"; text: string; choices?: string[] }
  | { kind: "describe"; drafts: Draft[] }
  | { kind: "cover"; post: string; covers: Cover[] };
export type Plan = { doing: string; ms: number; looking: string[]; reply: () => Reply };

/** Names for files that arrived with a camera's number. Written by hand, like the alt text. */
const names: Record<string, string> = {
  "IMG_4821.jpg": "Café by the window",
  "IMG_3977.jpg": "Long café table",
  "IMG_5210.jpg": "Boots on a stool",
};

/** Which picture suits which post, and why. Written by hand. */
const picks: [RegExp, [string, string][]][] = [
  [/old blog/, [["typewriter.jpg", "Old words, ready to move"], ["road-ahead.jpg", "Leaving for somewhere new"], ["laptop-and-notes.jpg", "From paper to screen"]]],
  [/12 charts/, [["times-square.jpg", "A year with the lights on"], ["road-ahead.jpg", "Looking back down the road"], ["gear-flat-lay.jpg", "Neat and measured, like a chart"]]],
  [/questions to ask/, [["IMG_4821.jpg", "Two people, one table"], ["studio-desk.jpg", "Rulers, for a review"], ["desk-research.jpg", "Work laid out to look over"]]],
  [/counting seats/, [["station-rush-hour.jpg", "Too many people to count"], ["IMG_3977.jpg", "A long table with no one counting"], ["customer-northwind-crowd.jpg", "Nobody in this room has a seat"]]],
  [/price/, [["expenses-coffee.jpg", "Receipts, for a post about price"], ["IMG_3977.jpg", "One table for the whole team"], ["station-rush-hour.jpg", "Any number of people"]]],
  [/onboarding|writers/, [["typewriter.jpg", "Where writers start"], ["studio-desk.jpg", "A desk ready for someone new"], ["laptop-and-notes.jpg", "A first day’s notes"]]],
];
const byCategory: Record<string, [string, string][]> = {
  Company: [["team-offsite-2026.jpg", "Your team, away together"], ["office-new-york.jpg", "Outside your New York office"], ["IMG_4821.jpg", "Quiet, and about people"]],
  "Customer stories": [["customer-summit-san-francisco.jpg", "From your customer summit"], ["customer-northwind-crowd.jpg", "A customer’s big night"], ["station-rush-hour.jpg", "Busy, like launch week"]],
  Guides: [["laptop-and-notes.jpg", "Notes beside the work"], ["desk-research.jpg", "Research, spread out"], ["typewriter.jpg", "About writing"]],
  Product: [["gear-flat-lay.jpg", "Tools, laid out plainly"], ["home-office.jpg", "Where people use it"], ["road-ahead.jpg", "What comes next"]],
};

const describe = (count: number) => `Describe the ${count === 1 ? "picture" : `${count} pictures`} that ${count === 1 ? "needs" : "need"} it`;
const cover = (post: Post) => `Find a cover for @${post.title}`;
const titled = (posts: Post[]) => posts.filter((post) => !post.trashed && post.title).sort((a, b) => Number(Boolean(a.cover)) - Number(Boolean(b.cover)) || b.at - a.at);
export const waiting = (items: MediaItem[]) => items.filter((item) => !item.deleted && needsAlt(item));

/** Things to ask, from what's really there. Best first. */
export function ideas(items: MediaItem[], posts: Post[]) {
  const count = waiting(items).length;
  const list = [count ? describe(count) : "", ...titled(posts).filter((post) => post.title.length <= 34).slice(0, 3).map(cover)].filter(Boolean);
  return list.length ? list : ["Check my pictures for alt text"];
}

/** What could finish the words so far. Ones that start the same way come first. */
export function complete(text: string, posts: Post[], list: string[]): { text: string; match?: [number, number] }[] {
  const typed = fold(text.trim());
  if (!typed) return list.slice(0, 3).map((one) => ({ text: one }));
  return [...new Set([...list, ...titled(posts).map(cover)])]
    .map((one) => ({ text: one, at: fold(one).indexOf(typed) }))
    .filter(({ text: one, at }) => fold(one) !== typed && (at === 0 || (at > 0 && typed.length > 2)))
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0))
    .slice(0, 4)
    .map(({ text: one, at }) => ({ text: one, match: [at, at + typed.length] }));
}

function coversFor(post: Post, items: MediaItem[]): Cover[] {
  const usable = items.filter((item) => !item.deleted && !item.upload && !item.local && item.kind === "image");
  const title = fold(post.title);
  // A picture that names something in the title beats anything we'd choose for it.
  const named = usable.flatMap((item) => {
    const word = fold(`${item.title} ${item.alt}`).split(/[^a-z0-9]+/).find((one) => one.length > 6 && title.includes(one));
    return word ? [[item.name, `Shows ${word.charAt(0).toUpperCase()}${word.slice(1)}`] as [string, string]] : [];
  });
  const chosen = [...(picks.find(([about]) => about.test(title))?.[1] ?? named), ...(byCategory[post.category ?? "Guides"] ?? byCategory.Guides)];
  const photo = /(?:\/id\/|\/samples\/)(\d+)/.exec(post.cover ?? "")?.[1];
  const covers = new Map<string, Cover>();
  for (const [name, why] of chosen) {
    const item = usable.find((one) => one.name === name);
    // Offering the cover it already has would be no help.
    if (item && !covers.has(item.id) && !(photo && item.src.startsWith(`/samples/${photo}-`))) covers.set(item.id, { id: item.id, why });
  }
  return [...covers.values()].slice(0, 3);
}

export type Suggestion = {
  key: string;
  /** What you'd have afterwards, not what's missing now. */
  gain: string;
  act: string;
  /** Sent to the bar, as if you'd typed it. */
  ask: string;
  /** The pictures it's about. */
  show: string[];
};

/** The most useful first: pictures nobody can find, then posts with no cover. */
export function suggestions(items: MediaItem[], posts: Post[]): Suggestion[] {
  const list = waiting(items);
  return [
    ...(list.length
      ? [{
          key: "describe",
          gain: list.length === 1 ? `Help “${list[0].title}” show up in search` : `Help ${list.length} pictures show up in search`,
          act: list.length === 1 ? "Describe it" : "Describe them",
          ask: describe(list.length),
          show: list.map((item) => item.id),
        }]
      : []),
    ...titled(posts)
      .filter((post) => !post.cover)
      .flatMap((post) => {
        const covers = coversFor(post, items);
        return covers.length ? [{ key: post.id, gain: `Give “${post.title}” a cover`, act: covers.length === 1 ? "See the pick" : `See ${covers.length} picks`, ask: cover(post), show: covers.map(({ id }) => id) }] : [];
      }),
  ];
}

/** Faked: reads what was asked, and says what happens and how long it takes. */
export function plan(ask: string, items: MediaItem[], posts: Post[], picked?: string): Plan {
  const said = fold(ask);
  const post =
    posts.find((one) => one.id === picked && said.includes(fold(one.title))) ??
    titled(posts)
      .filter((one) => said.includes(fold(one.title)))
      .sort((a, b) => b.title.length - a.title.length)[0];
  // Your own words decide, not the title you mentioned.
  const words = post ? said.replace(fold(post.title), "") : said;

  if (/describ|alt text|alt-text|caption|accessib/.test(words)) {
    const all = waiting(items);
    // Naming a picture means only that one.
    const named = all.filter((item) => said.includes(`“${fold(item.title)}”`));
    const list = named.length ? named : all;
    if (!list.length) return { doing: "Checking your pictures", ms: 900, looking: [], reply: () => ({ kind: "text", text: "Every picture already has a description." }) };
    return {
      doing: `Looking at ${list.length === 1 ? "one picture" : `${list.length} pictures`}`,
      ms: 1500 + list.length * 250,
      looking: list.map((item) => item.id),
      reply: () => ({
        kind: "describe",
        drafts: list.map((item) => {
          const name = item.title === item.name.replace(/\.[^.]+$/, "") ? names[item.name] : undefined;
          return { id: item.id, title: name ?? item.title, was: name && item.title, alt: item.suggestion ?? suggestionFor(item) ?? "" };
        }),
      }),
    };
  }

  const wantsPicture = /cover|picture|photo|image|something|find|suggest/.test(words);
  if (post && (wantsPicture || !words.replace(/[@\s]/g, ""))) {
    const covers = coversFor(post, items);
    return {
      doing: `Reading “${post.title}”`,
      ms: 1900,
      looking: [],
      reply: () => (covers.length ? { kind: "cover", post: post.id, covers } : { kind: "text", text: `Nothing in the library suits “${nameOf(post)}” yet. Upload a few pictures and ask again.` }),
    };
  }
  if (/cover/.test(words) || (wantsPicture && /post/.test(words))) {
    const bare = titled(posts).slice(0, 3);
    return { doing: "Checking your posts", ms: 700, looking: [], reply: () => ({ kind: "text", text: bare.length ? "Which post is it for?" : "There are no posts yet.", choices: bare.map(cover) }) };
  }
  return {
    doing: "Thinking",
    ms: 700,
    looking: [],
    reply: () => ({ kind: "text", text: "I can describe pictures, or find one for a post. To look for a file, use Search at the top.", choices: ideas(items, posts).slice(0, 2) }),
  };
}

export const skills = [
  { name: "describe", about: "Alt text for what needs it", ask: "Describe the pictures that need it" },
  { name: "cover", about: "A picture for a post", ask: "Find a cover for @" },
];
