import { kindOf, kinds, make, sampleAbout, samplePage, tones, type About, type Block, type BlockType, type Data, type Tone } from "./blocks";

/** A whole page, before it has a place in the store. */
export type Plan = { about: About; blocks: Block[] };

/**
 * Written by hand. What only the person can know is left as a [blank], so a page never states a date, a price or a
 * customer's words that nobody gave it.
 */
const block = (type: BlockType, data: Data, change: Partial<Block> = {}) => make(type, "", { ...change, data: { ...kindOf(type).data(), ...data } });
const photo = (id: number) => `https://picsum.photos/id/${id}/1600/1100`;

const wordpress = (): Plan => ({
  about: { title: "Leaving WordPress", path: "/wordpress", summary: "Move your site without losing a page, a picture or a link. See what comes with you, and plan the switch." },
  blocks: [
    block("hero", {
      heading: "Leave WordPress. Bring everything.",
      text: "Your pages, your pictures and every link people have saved. We move them, you check them, then you switch.",
      primary: { label: "Plan your move", href: "/contact" },
      secondary: { label: "What comes with you", href: "/wordpress#included" },
      picture: { src: photo(445), alt: "A laptop and a phone on a desk by a window" },
    }),
    block("features", {
      heading: "What comes with you",
      items: [
        { title: "Every page", text: "Posts, pages and drafts, sorted into blocks you can edit." },
        { title: "Every link", text: "Old addresses lead to the new ones, so nothing people saved breaks." },
        { title: "Every picture", text: "In one library, with the alt text you already wrote." },
      ],
    }),
    block("story", {
      heading: "No plugins to keep alive",
      text: "Editing, pictures and publishing are part of the same place. There’s nothing to update on a Friday night.",
      action: { label: "See how editing works", href: "/editing" },
      picture: { src: photo(180), alt: "A laptop beside an open notebook on a wooden desk" },
    }, { tone: "soft", layout: "right" }),
    block("quote", { quote: "[What a customer said about their move]", name: "[Their name]", role: "[Their role and company]" }, { tone: "dark" }),
    block("faq", {
      heading: "Before you move",
      items: [
        { title: "How long does it take?", text: "[How long a typical move takes]" },
        { title: "Can we keep publishing meanwhile?", text: "Yes. Your old site stays up until you decide to switch." },
        { title: "What if something looks wrong?", text: "You check every page before it goes live, and change anything on the spot." },
      ],
    }),
    block("cta", { heading: "Show us your site", text: "Send the address, and we’ll tell you what a move involves.", primary: { label: "Plan your move", href: "/contact" } }, { tone: "soft" }),
  ],
});

const event = (): Plan => ({
  about: { title: "Open day", path: "/open-day", summary: "Spend a day at the studio, see how we work and bring your questions." },
  blocks: [
    block("hero", {
      heading: "Come and see how it’s made",
      text: "[Date and time], at [address]. Doors are open all day, and so is the kitchen.",
      primary: { label: "Save a seat", href: "/open-day/sign-up" },
      secondary: { label: "How to get here", href: "/contact" },
      picture: { src: photo(1048), alt: "Office towers seen from the ground" },
    }, { layout: "below" }),
    block("features", {
      heading: "What’s on",
      items: [
        { title: "Build a page with us", text: "Bring an idea. Leave with it live." },
        { title: "Ask us anything", text: "Designers and developers, at one long table." },
        { title: "Meet the others", text: "People who run sites like yours, and the coffee they need for it." },
      ],
    }, { layout: "list" }),
    block("faq", {
      heading: "Good to know",
      items: [
        { title: "Does it cost anything?", text: "[Free, or the price]" },
        { title: "Do I have to stay all day?", text: "No. Come for an hour or for all of it." },
      ],
    }),
    block("cta", { heading: "There’s a chair for you", text: "Tell us you’re coming, so there’s enough cake.", primary: { label: "Save a seat", href: "/open-day/sign-up" } }),
  ],
});

const story = (): Plan => ({
  about: { title: "Northwind", path: "/customers/northwind", summary: "How Northwind’s marketing team moved forty landing pages in a week, and stopped waiting for text changes." },
  blocks: [
    block("hero", {
      heading: "Forty pages, moved in a week",
      text: "How Northwind’s marketing team stopped waiting for text changes.",
      primary: { label: "Start free", href: "/signup" },
      secondary: { label: "More customers", href: "/customers" },
      picture: { src: photo(452), alt: "People at a concert with their hands in the air" },
    }, { layout: "below" }),
    block("story", {
      heading: "Every comma was a ticket",
      text: "[What it was like before, in a sentence or two]",
      action: { label: "See how editing works", href: "/editing" },
      picture: { src: photo(20), alt: "A magazine, pencils and a phone on a pale desk" },
    }),
    // The quote already on the pricing page, so nothing here is made up.
    block("quote", {}, { layout: "photo", tone: "dark" }),
    block("features", {
      heading: "What changed",
      items: [
        { title: "Forty pages", text: "Moved in a week, by the people who write them." },
        { title: "[A number you can share]", text: "[What it measures]" },
        { title: "No text tickets", text: "Marketing changes its own words." },
      ],
    }),
    block("cta", {}, { tone: "soft" }),
  ],
});

/** For anything else: a sound structure with your subject on top, and blanks where it would have to guess. */
function landing(topic?: string): Plan {
  const name = topic ? topic[0].toUpperCase() + topic.slice(1) : "";
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").split("-").slice(0, 5).join("-");
  return {
    about: { title: name || "Landing page", path: `/${slug || "landing-page"}`, summary: "" },
    blocks: [
      block("hero", {
        heading: name || "[What you offer, in one line]",
        text: "[Who it’s for, and what they get]",
        primary: { label: "Get started", href: "/contact" },
        secondary: { label: "See how it works", href: "#how" },
        picture: { src: photo(1067), alt: "A city skyline at sunset" },
      }),
      block("features", {
        heading: "How it works",
        items: ["first", "second", "third"].map((step) => ({ title: `[The ${step} step]`, text: "[What happens, in a sentence]" })),
      }),
      block("quote", { quote: "[What a customer said]", name: "[Their name]", role: "[Their role and company]" }),
      block("cta", { heading: "Ready when you are", text: "[What happens after they click]", primary: { label: "Get started", href: "/contact" } }),
    ],
  };
}

export type Start = { key: string; name: string; about: string; plan: () => Plan };
export const starts: Start[] = [
  { key: "pricing", name: "Pricing", about: "A copy of your page", plan: () => ({ about: { ...sampleAbout, title: "Pricing copy", path: "/pricing-copy" }, blocks: samplePage }) },
  { key: "landing", name: "Landing page", about: "One offer, one button", plan: () => landing() },
  { key: "story", name: "Customer story", about: "Before, after and a quote", plan: story },
  { key: "event", name: "Event", about: "What, when and where", plan: event },
];

export const newIdeas = ["A page for teams leaving WordPress", "An event page for our open day", "A customer story about Northwind"];

export function planFor(ask: string): Plan {
  if (/wordpress|migrat|\bmov(e|ing) (their|your|a|our) (site|website)/i.test(ask)) return wordpress();
  if (/\b(event|open day|meetup|webinar|workshop|conference)\b/i.test(ask)) return event();
  if (/northwind|customer story|case study/i.test(ask)) return story();
  const topic = ask
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/^(please\s+)?(can you\s+)?(make|write|create|build|draft|design|start)?\s*(me|us)?\s*(an?|the|our)?\s*(new\s+)?(landing\s+|web\s+|simple\s+)?page\s*(for|about|on|that explains|to)?\s*/i, "")
    .replace(/^(our|the|an?|my)\s+/i, "");
  return landing(topic || undefined);
}

/* What the bar can do to a page that's already there. Each one really happens. */

const words: [BlockType, RegExp][] = [
  ["hero", /\bhero\b|\bheader\b/],
  ["logos", /\blogos?\b|\bcustomers?\b/],
  ["features", /\bfeatures?\b|\bpoints\b/],
  ["story", /\bpicture\b|\bphoto\b|\bstory\b/],
  ["quote", /\bquote\b|\btestimonial\b/],
  ["plans", /\bplans?\b|\bpric(es?|ing)\b/],
  ["compare", /\bcompar\w+\b|\btable\b/],
  ["faq", /\bquestions?\b|\bfaqs?\b|\banswers\b/],
  ["cta", /\bcall to action\b|\bcta\b/],
];
const typeIn = (text: string) =>
  words
    .map(([type, word]) => ({ type, at: text.search(word) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)[0]?.type;

export type Command =
  | { do: "add"; type: BlockType; at: number }
  | { do: "move"; id: string; to: number }
  | { do: "remove"; id: string }
  | { do: "tone"; id: string; tone: Tone };

const nameOf = (type: BlockType) => kindOf(type).name;

export function understand(ask: string, blocks: Block[]): Command | { problem: string } | undefined {
  const text = ask.toLowerCase();
  const spot = /\b(after|under|below|before|above|to the|at the)\b(.*)$/.exec(text);
  const type = typeIn(spot ? text.slice(0, spot.index) : text);
  if (!type) return;
  const from = blocks.findLastIndex((one) => one.type === type);
  const there = blocks[from];
  const missing = { problem: `There’s no ${nameOf(type).toLowerCase()} block on this page.` };

  /** Where it goes, counted without the block that's moving. */
  const place = (rest: Block[]) => {
    const near = spot && typeIn(spot[2]);
    const at = near ? rest.findIndex((one) => one.type === near) : -1;
    if (at >= 0) return /before|above/.test(spot![1]) ? at : at + 1;
    if (spot && /top|start|beginning/.test(spot[2])) return 0;
    if (spot && /bottom|end/.test(spot[2])) return rest.length;
    return rest.at(-1)?.type === "cta" && type !== "cta" ? rest.length - 1 : rest.length;
  };

  if (/\b(remove|delete|drop|take out|get rid)\b/.test(text)) return there ? { do: "remove", id: there.id } : missing;
  const tone = /\bdark\b|\bblack\b/.test(text) ? "dark" : /\bsoft\b|\bgr[ea]y\b/.test(text) ? "soft" : /\bwhite\b|\blight\b/.test(text) ? "plain" : undefined;
  if (tone) return there ? { do: "tone", id: there.id, tone } : missing;
  if (/\b(move|put|bring)\b/.test(text)) return there ? { do: "move", id: there.id, to: place(blocks.filter((one) => one !== there)) } : missing;
  if (/\b(add|insert|include|write|need|want|with)\b/.test(text)) return { do: "add", type, at: place(blocks) };
}

/** Only what would change something on this page. */
export function pageIdeas(blocks: Block[]) {
  const has = (type: BlockType) => blocks.some((one) => one.type === type);
  const at = (type: BlockType) => blocks.findIndex((one) => one.type === type);
  return [
    !has("faq") && "Add questions people ask",
    !has("quote") && "Add a quote after the hero",
    !has("plans") && "Add plans before the call to action",
    has("quote") && has("hero") && at("quote") !== at("hero") + 1 && "Move the quote under the hero",
    has("features") && blocks[at("features")].tone !== "dark" && "Make the features dark",
    !has("logos") && has("hero") && "Add customers after the hero",
    has("logos") && "Remove the customers",
    has("faq") && blocks[at("faq")].tone !== "soft" && "Make the questions soft",
  ].filter((one) => typeof one === "string");
}

export const toneName = (tone: Tone) => tones.find(([key]) => key === tone)![1].toLowerCase();

/** The rest of a sentence, from what's offered and every block there is. */
export function complete(text: string, ideas: string[], blank: boolean) {
  const query = text.trim().toLowerCase();
  const all = blank ? ideas : [...ideas, ...kinds.map((kind) => `Add ${kind.name.toLowerCase()}`)];
  if (!query) return ideas.slice(0, 3).map((one) => ({ text: one }));
  return all.flatMap((one) => {
    const at = one.toLowerCase().indexOf(query);
    return at < 0 ? [] : [{ text: one, match: [at, at + query.length] as [number, number] }];
  }).slice(0, 4);
}

export const blankIn = /\[[^[\]]+\]/g;
/** How much is still left for the person to say. */
export const countBlanks = (blocks: Block[]) => (JSON.stringify(blocks.map((one) => one.data)).slice(1, -1).replace(/\\"/g, "").match(/"[^"]*"/g) ?? []).join("").match(blankIn)?.length ?? 0;
