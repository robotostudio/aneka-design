import type { Post } from "./store";

export const people = ["You", "Priya Nair", "Jonas Weber", "Amara Obi", "Lena Fischer"];
export const categories = ["Company", "Customer stories", "Guides", "Product"];

const hour = 60;
const day = 24 * hour;
const [You, Priya, Jonas, Amara, Lena] = people;
const [Company, Customers, Guides, Product] = categories;

/** Title, author, minutes ago, category, photo from Lorem Picsum, then D for a draft, E for unpublished edits, S for starred. */
type Row = [string, string, number, string?, number?, string?];

const rows: Row[] = [
  // The post the sign-in panel publishes, so signing in opens onto it.
  ["How we price for teams", You, 0, Product, 637, "S"],
  ["What changed in December", Priya, hour, Product, 403],
  ["A guide to onboarding your first ten writers", Jonas, 3 * hour, Guides, 534, "D"],
  ["Five questions to ask before your next content review, and what to do with the answers when nobody in the room agrees with each other", Priya, 5 * hour, Guides, undefined, "D"],
  ["How Northwind cut its launch time in half", You, day, Customers, 452, "ES"],
  ["", Amara, 1.2 * day, undefined, undefined, "D"],
  ["Meet the Lisbon team", Jonas, 2 * day, Company, 164],
  ["The editorial calendar we actually use", You, 2.4 * day, Guides, 180],
  ["Why we stopped counting seats", Lena, 3 * day, Company, 431, "D"],
  ["Writing for people who skim", Amara, 4 * day, Guides, 445],
  ["Tables, at last", Priya, 5 * day, Product, 60],
  ["Customer summit, San Francisco: the talks", Jonas, 6 * day, Company, 392, "E"],
  ["How a team of three runs 40 landing pages", You, 8 * day, Customers, 63],
  ["A field guide to good headlines", Lena, 9 * day, Guides, 24],
  ["Bringing your old blog with you", You, 10 * day, Guides, undefined, "D"],
  ["What we learned from 40 customer calls", Priya, 11 * day, Company, 513],
  ["Images that load before you notice", Jonas, 13 * day, Product, 250],
  ["How Fable & Co. rebuilt their help center in a week", Amara, 14 * day, Customers, 180],
  ["The case for shorter posts", You, 16 * day, Guides, 26],
  ["A style guide people will open twice", Lena, 17 * day, Guides, 24],
  ["Links that don't break when pages move", Priya, 19 * day, Product, 119],
  ["Working from trains, cafés and one lighthouse", Jonas, 21 * day, Company, 299],
  ["Alt text, without the guesswork", Amara, 23 * day, Guides, 48],
  ["What a good brief looks like", You, 25 * day, Guides, 20, "S"],
  ["How Harbor Health keeps 12 editors in step", Priya, 28 * day, Customers, 367],
  ["Our year in 12 charts", Lena, 32 * day, Company, undefined, "D"],
  ["Faster search, everywhere", Jonas, 36 * day, Product, 3],
  ["The post nobody wanted to write", You, 40 * day, Company, 42],
  ["How to retire a page kindly", Amara, 44 * day, Guides, 473],
  ["Paste from anywhere", Priya, 49 * day, Product, 6],
  ["Inside the Istanbul launch", Jonas, 55 * day, Customers, 670],
  ["Naming things: a survival guide", Lena, 61 * day, Guides, 1073],
  ["A calmer way to publish", You, 68 * day, Product, 519],
  ["Hiring our first editor", Priya, 76 * day, Company, 274],
  ["Why every post has one job", Amara, 85 * day, Guides, 201],
  ["Hello from Roboto Studio", You, 120 * day, Company, 348],
];

const slugOf = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .split(/[\s-]+/)
    .slice(0, 8)
    .join("-");

const make = ([title, by, ago, category, photo, flags = ""]: Row, index: number): Post => ({
  id: `post-${index}`,
  title,
  slug: slugOf(title),
  status: flags.includes("D") ? "draft" : "published",
  edited: flags.includes("E"),
  starred: flags.includes("S"),
  category,
  by,
  at: Date.now() - ago * 60_000,
  age: ago,
  cover: photo === undefined ? undefined : `https://picsum.photos/id/${photo}/132/132`,
});

export const samplePosts = () => rows.map(make);

/** Enough to feel a big workspace. Titles repeat with a year on the end. */
export const manyPosts = () =>
  Array.from({ length: 2000 }, (_, index) => {
    const [title, by, ago, ...rest] = rows[index % rows.length];
    const round = Math.floor(index / rows.length);
    return make([title && round ? `${title} (${2026 - (round % 9)})` : title, by, ago + round * 45 * hour, ...rest], index);
  });
