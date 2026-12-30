import type { JSONContent } from "@tiptap/react";
import { bullets, h, p, quote, steps, table } from "./blocks";

/**
 * What the Ask bar in Posts "wrote", by title, because each draft gets a random id. The titles live in
 * posts/ask/scenarios.ts, and each draft agrees with the post it follows.
 */
const drafts: Record<string, JSONContent[]> = {
  "How we price for teams, six months on": [
    p("Six months ago we stopped charging for seats. You pay for the sites you publish, and everyone on your team can write. Here's what happened next, including the part we got wrong."),
    h(2, "More people write now"),
    p("We expected teams to invite a few more editors. They invited people we hadn't pictured: support leads, lawyers, a founder who only fixes commas."),
    bullets(
      "Support corrects an out-of-date answer the day they spot it",
      "Legal reads the draft itself, instead of a copy in an email",
      "Freelancers start on day one, with no seat to approve",
    ),
    h(2, "What we got wrong"),
    p("The jump from one site to five was too big. Teams with two sites were paying for three they didn't use, and they told us so."),
    h(2, "What we're changing"),
    p("There's a new plan in the middle. The other two stay as they are."),
    table(
      ["Plan", "Sites", "Price"],
      ["Starter", "1", "$49 a month"],
      ["Studio (new)", "2", "$89 a month"],
      ["Growth", "5", "$199 a month"],
    ),
    p("Nothing changes unless you want it to. If you're on Growth with one or two sites, you can move down today and we'll credit the difference."),
  ],
  "What's coming in January": [
    p("December brought tables and a long list of fixes. January is for the smaller things you asked for once you'd used them."),
    h(2, "Images you can resize"),
    p("Drag either side of an image to make it smaller. It stays centered, and you can undo it like any other change. This arrives in the second week of January."),
    h(2, "Suggested alt text"),
    p("Add a picture and we'll suggest a description for people who can't see it. You read it, change it if you need to, and decide whether to use it. Look for this one at the end of the month."),
    h(2, "Still in progress"),
    p("We're working on these, but we won't promise a date yet:"),
    bullets("Moving a post from one site to another", "Finding an old image by what's in it", "Seeing who changed a page, and when"),
    p("We'll write again in February with what shipped and what slipped."),
  ],
  "Your first ten writers, three months in": [
    p("In the first month, new writers ask where things are. By the third, they know. Now they want to know if what they're writing is any good."),
    p("That question is harder to answer in a welcome guide. Here's what has worked for us."),
    h(2, "Notice who has gone quiet"),
    p("Look for anyone who hasn't published in four weeks, then ask what happened to their last draft. It has usually been waiting for someone to read it."),
    h(2, "Give one piece of feedback"),
    p("A page of notes is hard to act on. Pick the change that would help most, explain why, and save the rest for next time."),
    h(3, "A check-in that takes 15 minutes"),
    steps(
      "Ask which of their posts they like best",
      "Read the opening of it together",
      "Agree on one thing to try in the next post",
    ),
    h(2, "Ask them to welcome the next ten"),
    p("Someone who joined three months ago still remembers what confused them. Give them your onboarding guide and ask them to fix it before the next group starts."),
  ],
  "What Northwind did with the time it saved": [
    p("Last time, we told you how Northwind cut its launch time in half. We went back to find out where those extra weeks went."),
    h(2, "Launches got calmer"),
    p("Northwind runs about as many launches as it did before. The difference is the week leading up to each one. Pages are finished early, so sales and support can read them while there's still time to change something."),
    h(2, "Old jobs got done"),
    p("The team also worked through a list that had been growing for two years:"),
    bullets(
      "They rewrote the 30 help pages people visit most",
      "They retired a product section nobody had looked after",
      "They gave every landing page an owner",
    ),
    h(2, "Their advice"),
    quote("Decide what the time is for before you save it. Ours nearly disappeared into meetings."),
    p("That's from Northwind's head of marketing, who now blocks out one morning a week for pages that need care."),
    h(2, "What they're trying next"),
    p("The slowest step is now the one before writing: getting an idea approved. They're testing a shorter version of it this quarter, and we'll check in again when it's done."),
  ],
};

/** True of any post, so it says nothing the writer would have to take back. */
const continued = (before: string): JSONContent[] => [
  p(`This picks up where “${before}” left off. If you haven't read that one yet, start there.`),
  h(2, "What has changed since"),
  p("The main point still stands. Some of the details have moved on, and those are what this post is about."),
  h(2, "What people asked us"),
  p("Three questions came up more than any others:"),
  bullets("What would you do differently now?", "Where should someone new to this begin?", "What happens next?"),
  h(2, "What we'd do differently"),
  p("We'd have shared it sooner, and said more about the parts we weren't sure of. Those turned out to be the parts people most wanted to talk about."),
  h(2, "What happens next"),
  p("We'll keep this post up to date as things change. If something here doesn't match what you've seen, tell us and we'll correct it."),
];

/** Posts in the list that people are likely to open, by id. */
const originals: Record<string, JSONContent[]> = {
  // What changed in December
  "post-1": [
    p("December was a month for finishing things. Tables are here, and we worked through a long list of fixes you'd sent us during the year."),
    h(2, "Tables"),
    p("You can now add a table to any post. Press / and choose Table, or paste one in from a document you already have. The top row is the header, and you can add rows and columns as you go."),
    p("They're good for plans, opening hours and anything people want to compare. For a short list, bullets are still easier to read on a phone."),
    h(2, "What we fixed"),
    bullets(
      "Pasting from Google Docs keeps your headings and lists",
      "Undo now covers the title as well as the text",
      "A long title no longer hides the buttons beside it",
      "Images hold their place while they load, so the page doesn't jump",
      "Search finds words inside captions",
    ),
    h(2, "Thank you for the reports"),
    p("Most of that list started as a message from one of you. If something still gets in your way, reply to this post and tell us what you were trying to do."),
  ],
  // A guide to onboarding your first ten writers. The Ask bar says it only needs an ending, so it stops before one.
  "post-2": [
    p("Your first writer learns by sitting next to you. That stops working somewhere around the fourth. By the tenth, you need a way in that doesn't depend on who is free that day."),
    p("This is the guide we give to teams who are about to grow. It covers the first month, one week at a time."),
    h(2, "Before they start"),
    p("Set up their account the day before, and choose a first post for them. It should be small, real and something you'd publish anyway."),
    bullets(
      "One post that shows how you like things written",
      "One post that went badly, with a note on why",
      "The name of the person who will read their first draft",
    ),
    h(2, "Week one: publish something"),
    p("Aim for one short post live by Friday. It teaches them where everything is, and it gives them something to show. A new writer who has published once asks better questions."),
    h(2, "Weeks two and three: find their pace"),
    p("Give them two posts at once, one easy and one that needs an interview. Read both drafts within a day. Waiting is what new writers find hardest, because they can't tell if it means trouble."),
    table(
      ["When", "What they write", "What you do"],
      ["Week 1", "One short post", "Read it with them"],
      ["Weeks 2 and 3", "Two posts, one with an interview", "Reply within a day"],
      ["Week 4", "A post they suggested", "Only answer questions"],
    ),
    h(2, "Week four: step back"),
    p("Ask them to suggest the next post and take it all the way to publishing. Stay close enough to answer questions, and leave the decisions to them."),
    h(2, "After the first month"),
    { type: "paragraph" },
  ],
  // How Northwind cut its launch time in half. Its last paragraph is the edit that isn't live yet.
  "post-4": [
    p("A product launch at Northwind used to take six weeks. The product was ready in two. The other four went on getting a dozen pages written, checked and published in the right order."),
    p("Their last three launches took three weeks each. Here's what they changed."),
    h(2, "They counted the waiting"),
    p("Before changing anything, the team wrote down where each page spent its time. Writing took about five days. Pages then sat for more than two weeks, waiting for someone to notice it was their turn."),
    h(2, "They started from last time"),
    p("Every launch needs the same set of pages, so they stopped beginning with a blank one. The announcement, the help pages and the pricing update now start as copies of the previous launch."),
    h(2, "They gave each page one reader"),
    p("Five people used to approve every page. Now one person does, and that person's name is on it from the start. Legal still reads anything with a price or a promise in it."),
    h(2, "What it looks like now"),
    table(
      ["", "Before", "Now"],
      ["From brief to live", "6 weeks", "3 weeks"],
      ["People who approve a page", "5", "1"],
      ["Pages started from scratch", "12", "3"],
    ),
    quote("We thought we were slow at writing. We were slow at passing things on."),
    p("That's how Northwind's head of marketing puts it. The team's next question is what to do with the three weeks they got back."),
  ],
};

const plain = (title: string) => title.trim().replaceAll("’", "'");
const suffix = ", continued";

/** The words of a post from the list, or undefined if nobody has written them. */
export function wordsFor({ id, title }: { id: string; title: string }): JSONContent[] | undefined {
  if (originals[id]) return originals[id];
  const name = plain(title);
  return drafts[name] ?? (name.endsWith(suffix) ? continued(title.trim().slice(0, -suffix.length)) : undefined);
}
