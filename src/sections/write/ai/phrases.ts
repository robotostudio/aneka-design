/** What the AI "writes", by hand. Everything is matched on words, so an edited post still works. */
const plain = (text: string) => text.trim().replaceAll("’", "'");

const shorter: Record<string, string> = {
  // After "clearer", since people ask for one and then the other.
  "Most teams start with two or three people. A year later there are twenty, and counting seats gets in the way of inviting someone new.":
    "Most teams start with two or three people. A year later there are twenty, and counting seats gets in the way.",
  "Every plan has unlimited editors. Invite as many people as you like, and only pay for the sites you publish.":
    "Every plan has unlimited editors. You only pay for the sites you publish.",
  "We'll tell you a month before your price changes, and you can move back to a smaller plan whenever you like.":
    "We'll tell you a month before your price changes, and you can always move back to a smaller plan.",
  "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats before inviting someone new.":
    "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats.",
  "Every plan has unlimited editors. You pay for the sites you publish, not for the people who write them.":
    "Every plan has unlimited editors. You pay for the sites you publish.",
  "We'll tell you a month before anything changes, and you can move back down whenever you like.":
    "We'll tell you a month before anything changes, and you can move back down.",
  "December was a month for finishing things. Tables are here, and we worked through a long list of fixes you'd sent us during the year.":
    "Tables are here, and we worked through a long list of fixes you'd sent us during the year.",
  "You can now add a table to any post. Press / and choose Table, or paste one in from a document you already have. The top row is the header, and you can add rows and columns as you go.":
    "You can now add a table to any post. Press / and choose Table, or paste one in. The top row is the header.",
  "They're good for plans, opening hours and anything people want to compare. For a short list, bullets are still easier to read on a phone.":
    "They're good for anything people want to compare. For a short list, bullets are still easier to read.",
  "Most of that list started as a message from one of you. If something still gets in your way, reply to this post and tell us what you were trying to do.":
    "Most of that list started as a message from one of you. If something still gets in your way, reply to this post and tell us.",
  "Your first writer learns by sitting next to you. That stops working somewhere around the fourth. By the tenth, you need a way in that doesn't depend on who is free that day.":
    "Your first writer learns by sitting next to you. By the tenth, you need a way in that doesn't depend on who is free that day.",
  "Give them two posts at once, one easy and one that needs an interview. Read both drafts within a day. Waiting is what new writers find hardest, because they can't tell if it means trouble.":
    "Give them two posts at once, one easy and one that needs an interview. Read both drafts within a day. Waiting is what new writers find hardest.",
  "A product launch at Northwind used to take six weeks. The product was ready in two. The other four went on getting a dozen pages written, checked and published in the right order.":
    "A product launch at Northwind used to take six weeks. The product was ready in two. The other four went on getting a dozen pages published.",
  "Before changing anything, the team wrote down where each page spent its time. Writing took about five days. Pages then sat for more than two weeks, waiting for someone to notice it was their turn.":
    "First, the team wrote down where each page spent its time. Writing took about five days. Pages then sat for more than two weeks, waiting for someone.",
};

/** For when you ask again. */
const shorterStill: Record<string, string> = {
  "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats before inviting someone new.":
    "Most teams start with two or three people. A year later there are twenty.",
  "Every plan has unlimited editors. You pay for the sites you publish, not for the people who write them.":
    "Every plan has unlimited editors. You pay for sites.",
  "We'll tell you a month before anything changes, and you can move back down whenever you like.":
    "We'll tell you a month before anything changes.",
  "Your first writer learns by sitting next to you. That stops working somewhere around the fourth. By the tenth, you need a way in that doesn't depend on who is free that day.":
    "Your first writer learns by sitting next to you. That stops working somewhere around the fourth.",
  "Give them two posts at once, one easy and one that needs an interview. Read both drafts within a day. Waiting is what new writers find hardest, because they can't tell if it means trouble.":
    "Give them two posts at once, one easy and one that needs an interview. Read both drafts within a day.",
};

const clearer: Record<string, string> = {
  // After "shorter".
  "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats.":
    "Most teams start with two or three people. A year later there are twenty, and nobody wants to pay for each one.",
  "We'll tell you a month before anything changes, and you can move back down.":
    "We'll tell you a month before your price changes, and you can move back to a smaller plan.",
  "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats before inviting someone new.":
    "Most teams start with two or three people. A year later there are twenty, and counting seats gets in the way of inviting someone new.",
  "Every plan has unlimited editors. You pay for the sites you publish, not for the people who write them.":
    "Every plan has unlimited editors. Invite as many people as you like, and only pay for the sites you publish.",
  "We'll tell you a month before anything changes, and you can move back down whenever you like.":
    "We'll tell you a month before your price changes, and you can move back to a smaller plan whenever you like.",
};

const swaps: [RegExp, string][] = [
  [/\bin order to\b/gi, "to"], [/\butili[sz]e(s|d)?\b/gi, "use$1"], [/\bleverage\b/gi, "use"],
  [/\bdue to the fact that\b/gi, "because"], [/\bat this point in time\b/gi, "now"], [/\bprior to\b/gi, "before"],
  [/\ba large number of\b/gi, "many"], [/\bin the event that\b/gi, "if"], [/\bfacilitate(s|d)?\b/gi, "help$1"],
  [/\bcommence(s|d)?\b/gi, "start$1"], [/\badditional\b/gi, "more"], [/\bapproximately\b/gi, "about"],
];
const filler = /\s?\b(really|very|just|actually|basically|quite|simply|literally|in fact|of course)\b(?=[\s,.])/gi;
const typos: Record<string, string> = {
  teh: "the", recieve: "receive", seperate: "separate", definately: "definitely", occured: "occurred", untill: "until",
  wich: "which", becuase: "because", adress: "address", acheive: "achieve", beleive: "believe", thier: "their",
  accomodate: "accommodate", tommorow: "tomorrow", writting: "writing", publsih: "publish", dont: "don't", cant: "can't", wont: "won't",
};

const swap = (text: string) => swaps.reduce((now, [from, to]) => now.replace(from, to), text);
const startBig = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const shorten = (text: string, again = false) => (again && shorterStill[plain(text)]) || shorter[plain(text)] || startBig(swap(text).replace(filler, "").trimStart());
export const clarify = (text: string) => clearer[plain(text)] ?? swap(text);
export const spell = (text: string) =>
  text
    .replace(/[a-z]+/gi, (word) => {
      const right = typos[word.toLowerCase()];
      return right ? (/^[A-Z]/.test(word) ? startBig(right) : right) : word;
    })
    .replace(/\b(\w+) \1\b/gi, "$1")
    .replace(/ {2,}/g, " ")
    .replace(/ +([,.!?;:])/g, "$1")
    .replace(/(^|[.!?] )([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());

type Known = { about: RegExp; titles: string[]; ending: string[] };
const known: Known[] = [
  {
    about: /\bpric/i,
    titles: ["Pay for sites, not seats", "Why your whole team can write for one price", "One price, however many people write"],
    ending: ["Pick the plan that fits the sites you have today. When that changes, your plan can change with it, and nobody has to ask for an account."],
  },
  {
    about: /\bdecember\b/i,
    titles: ["Tables are here, with a long list of fixes", "Tables, and everything we fixed in December", "What you asked for in December"],
    ending: ["We'll write again at the end of January with what comes next."],
  },
  {
    about: /\bonboard|\bwriters\b/i,
    titles: ["How to welcome your first ten writers", "A first month that works for new writers", "Four weeks to a confident new writer"],
    ending: [
      "By now they can take an idea all the way to a live post without you. Keep one short check-in a month, and use it to ask what slowed them down.",
      "Then give them this guide and ask them to fix the part that confused them. Your next writer will start with a better one.",
    ],
  },
  {
    about: /\bnorthwind\b/i,
    titles: ["From six weeks to three: how Northwind launches now", "Northwind was never slow at writing", "The two weeks Northwind stopped waiting"],
    ending: ["If your launches feel slow, start where they did. Write down where each page waits, and for whom, before you change anything else."],
  },
];
export const knownFor = (title: string) => known.find(({ about }) => about.test(title));
