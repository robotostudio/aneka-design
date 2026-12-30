import { workspace } from "@/lib/workspace";
import { ago, nameOf, slugFor } from "../format";
import { add, setMaking, update, type Post } from "../store";
import { canPublish } from "./publish";

/** What it can do, all written by hand. */
export type Result = { id: string; note: string };
export type Reply = {
  text: string;
  results?: Result[];
  /** A post this reply made, so it can be taken back. */
  made?: string;
  /** A post it could put live, once you say so. */
  publish?: string;
  /** Things to ask next, as buttons. */
  choices?: string[];
};
export type Step = { doing: string; ms: number; run?: () => void };
export type Plan = { steps: Step[]; reply: () => Reply; /** The post it adds on the way. */ makes?: string };

export const skills = [
  { name: "ready-drafts", about: "Drafts closest to ready", ask: "Which drafts are closest to ready?" },
  { name: "follow-up", about: "Write what comes next", ask: "Write a follow-up to @How we price for teams" },
  { name: "publish", about: "Put a post live", ask: "Publish @" },
];

/** In the order it would finish them. */
const reasons: Record<string, string> = {
  "post-2": "Written and has a cover. It only needs an ending.",
  "post-8": "Finished 3 days ago. Nobody has read it back yet.",
  "post-0": "Has a cover and a category. The prices need a last check.",
  "post-14": "The steps are all there, but it has no cover.",
};

/** Fetched before it's needed, so it develops on the row instead of popping in. */
const cover = "https://picsum.photos/id/119/132/132";
/** Write has the text for each of these, found by title, in write/drafts.ts. Change both together. */
const titles: Record<string, string> = {
  "post-0": "How we price for teams, six months on",
  "post-1": "What’s coming in January",
  "post-2": "Your first ten writers, three months in",
  "post-4": "What Northwind did with the time it saved",
};

function readyDrafts(posts: Post[]): Plan {
  const drafts = posts.filter((post) => !post.trashed && post.status === "draft");
  const close = Object.keys(reasons).filter((id) => drafts.some((post) => post.id === id)).slice(0, 3);
  return {
    steps: [
      { doing: "Looking through your drafts", ms: 1100 },
      { doing: `Reading ${drafts.length} ${drafts.length === 1 ? "draft" : "drafts"}`, ms: 1500 },
    ],
    reply: () =>
      close.length
        ? {
            text: close.length === 1 ? "One is close." : `${["", "", "Two", "Three"][close.length]} are close. I’d start at the top.`,
            results: close.map((id) => ({ id, note: reasons[id] })),
          }
        : { text: "Nothing is close yet." },
  };
}

function unpublished(posts: Post[]): Plan {
  const edited = posts.filter((post) => !post.trashed && post.edited).sort((a, b) => b.at - a.at);
  return {
    steps: [{ doing: "Comparing your posts with what’s live", ms: 1500 }],
    reply: () =>
      edited.length
        ? {
            text: `${edited.length === 1 ? "One live post has" : `${edited.length} live posts have`} edits that aren’t out yet.`,
            results: edited.slice(0, 4).map((post) => ({ id: post.id, note: `${post.by} · ${ago(post.at)}` })),
          }
        : { text: "Everything live is up to date." },
  };
}

function followUp(posts: Post[], mentioned?: Post): Plan {
  // The same test as `ideas`, which offers it.
  if (!mentioned && !posts.some((post) => !post.trashed && post.title)) return write(`Hello from ${workspace.name}`, "Company", [`Reading about ${workspace.name}`, "Planning a short hello"]);
  const about = mentioned?.title ? mentioned : posts.find((post) => !post.trashed && post.title && post.status === "published");
  if (!about) return { steps: [{ doing: "Looking for a post", ms: 900 }], reply: () => ({ text: "There’s no post to follow up yet." }) };
  return write(titles[about.id] ?? `${about.title}, continued`, about.category, [`Reading “${nameOf(about)}”`, "Planning what comes next"]);
}

/** Adds a draft to the list while you watch. */
function write(title: string, category: string | undefined, before: string[]): Plan {
  const id = crypto.randomUUID();
  new Image().src = cover;
  new Image().src = cover.replace("/132/132", "/640/360");
  return {
    makes: id,
    steps: [
      ...before.map((doing) => ({ doing, ms: 1200 })),
      {
        doing: "Writing the draft",
        ms: 2600,
        run: () => {
          setMaking({ id, stage: "writing", kind: "draft" });
          add({ id, title, slug: slugFor(title), category });
        },
      },
      { doing: "Choosing a cover", ms: 1300, run: () => update([id], { cover }) },
    ],
    reply: () => {
      setMaking({ id, stage: "landed", kind: "draft" });
      return { text: "Here’s a first draft.", results: [{ id, note: "Draft · just now" }], made: id };
    },
  };
}

function publish(posts: Post[], post?: Post): Plan {
  if (!post) {
    const waiting = posts.filter((one) => canPublish(one) && one.title).sort((a, b) => b.at - a.at);
    return {
      steps: [{ doing: "Looking for the post", ms: 700 }],
      reply: () =>
        waiting.length
          ? { text: "Which one? Pick one here, or type @ to find it.", choices: waiting.slice(0, 3).map((one) => `Publish @${one.title}`) }
          : { text: posts.some((one) => !one.trashed) ? "Everything is already live." : "There’s nothing to publish yet." },
    };
  }
  return {
    steps: [{ doing: `Checking “${nameOf(post)}”`, ms: 1100 }],
    reply: () => {
      if (!canPublish(post)) return { text: "It’s already live, with nothing new to publish.", results: [{ id: post.id, note: `Published · ${ago(post.at)}` }] };
      if (!post.title.trim()) return { text: "It needs a title before it can go live.", results: [{ id: post.id, note: "Open it to add one" }] };
      return { text: "", publish: post.id };
    },
  };
}

/** The post a question names. The longest name wins, so one that starts like another isn't mistaken for it. */
function mentionedIn(ask: string, posts: Post[], picked?: string) {
  const said = ask.toLowerCase();
  return posts
    .filter((post) => !post.trashed && said.includes(nameOf(post).toLowerCase()))
    .sort((a, b) => nameOf(b).length - nameOf(a).length || Number(b.id === picked) - Number(a.id === picked) || Number(canPublish(b)) - Number(canPublish(a)) || b.at - a.at)[0];
}

/** `picked` is the post chosen from the menu, for when two share a name. */
export function plan(ask: string, posts: Post[], picked?: string): Plan {
  const post = mentionedIn(ask, posts, picked);
  // What you want is in your own words. A title can say "write" or "ready" too.
  const words = post ? ask.toLowerCase().replace(nameOf(post).toLowerCase(), "") : ask;
  if (/^\W*(please\s+)?publish\b|\bgo live\b|\b(make|put|set)\b.*\blive\b/i.test(words)) return publish(posts, post);
  if (/unpublished|edits/i.test(words)) return unpublished(posts);
  if (/follow|sequel|next post|write/i.test(words)) return followUp(posts, post);
  if (/draft|ready|finish|close/i.test(words)) return readyDrafts(posts);
  return { steps: [{ doing: "Thinking", ms: 900 }], reply: () => ({ text: "I only know a few things in this prototype. Try one:", choices: skills.map((skill) => skill.ask) }) };
}
