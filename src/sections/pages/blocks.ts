/** What a page is made of, and the sample page. Every block arrives filled in, so it never has to be imagined. */

export type Picture = { id?: string; src: string; alt: string };
export type Link = { label: string; href: string };
export type Data = { [field: string]: string | number | boolean | Picture | Link | Data[] };
export type BlockType = "hero" | "logos" | "plans" | "features" | "story" | "quote" | "compare" | "faq" | "cta";
export type Tone = "plain" | "soft" | "dark";
export type Block = { id: string; type: BlockType; layout: string; tone: Tone; data: Data };

/** What the side panel shows for a block, in the order it reads on the page. */
export type Field =
  | { at: string; label: string; kind: "line" | "lines" | "link" | "picture" }
  | { at: string; label: string; kind: "items"; one: string; name: string; note?: string; fields: Field[] };

type Kind = {
  type: BlockType;
  name: string;
  about: string;
  layouts: [key: string, label: string][];
  tone: Tone;
  data: () => Data;
};

const line = (at: string, label: string): Field => ({ at, label, kind: "line" });
const lines = (at: string, label: string): Field => ({ at, label, kind: "lines" });
const link = (at: string, label: string): Field => ({ at, label, kind: "link" });
const picture: Field = { at: "picture", label: "Picture", kind: "picture" };
const titled = (label: string, one: string, title: string, text: string): Field => ({
  at: "items", label, kind: "items", one, name: "title", fields: [line("title", title), lines("text", text)],
});

export const fields: Record<BlockType, Field[]> = {
  hero: [line("heading", "Heading"), lines("text", "Text"), link("primary", "Main button"), link("secondary", "Second button"), picture],
  logos: [line("heading", "Heading"), { at: "items", label: "Customers", kind: "items", one: "customer", name: "name", fields: [line("name", "Name")] }],
  plans: [
    line("heading", "Heading"),
    {
      at: "items", label: "Plans", kind: "items", one: "plan", name: "name", note: "price",
      fields: [line("name", "Name"), line("price", "Price"), line("per", "After the price"), lines("text", "Text"), { at: "points", label: "What’s included", kind: "items", one: "line", name: "text", fields: [line("text", "Text")] }, link("action", "Button")],
    },
  ],
  features: [line("heading", "Heading"), titled("Points", "point", "Title", "Text")],
  story: [line("heading", "Heading"), lines("text", "Text"), link("action", "Button"), picture],
  quote: [lines("quote", "Quote"), line("name", "Name"), line("role", "Role"), picture],
  compare: [
    line("heading", "Heading"), line("first", "First column"), line("second", "Second column"), line("third", "Third column"),
    { at: "items", label: "Rows", kind: "items", one: "row", name: "label", fields: [line("label", "Detail"), line("a", "First column"), line("b", "Second column"), line("c", "Third column")] },
  ],
  faq: [line("heading", "Heading"), titled("Questions", "question", "Question", "Answer")],
  cta: [line("heading", "Heading"), lines("text", "Text"), link("primary", "Button")],
};
/** A layout can leave the picture out, and then its field would change nothing you can see. */
export const fieldsOf = ({ type, layout }: Block) =>
  fields[type].filter((field) => field.kind !== "picture" || !(layout === "words" || (type === "quote" && layout === "centre")));

/** Photos that come with the project, so the demo works without internet. */
const saved = new Set([20, 180, 445, 452, 1027, 1048, 1067]);
/** The number is the photo's Lorem Picsum id. Credits are in public/samples/README.md. */
export const photo = (id: number) => `/samples/${id}-1600.webp`;
/** Pages kept in a browser may still have the web address of a photo that's in the project now. */
export const here = (text: string) =>
  text.replace(/https:\/\/picsum\.photos\/id\/(\d+)\/\d+\/\d+(\.webp)?/g, (address, id) => (saved.has(Number(id)) ? photo(Number(id)) : address));

export const kinds: Kind[] = [
  {
    type: "hero",
    name: "Hero",
    about: "Headline, buttons and a picture",
    layouts: [["side", "Beside"], ["below", "Below"], ["words", "No picture"]],
    tone: "plain",
    data: () => ({
      heading: "Your site, at the speed you think",
      text: "Write it, see it, publish it. The page you edit is the page people get.",
      primary: { label: "Start free", href: "/signup" },
      secondary: { label: "Watch the tour", href: "/tour" },
      picture: { src: photo(180), alt: "A laptop beside an open notebook on a wooden desk" },
    }),
  },
  {
    type: "logos",
    name: "Customers",
    about: "Names people know",
    layouts: [["row", "One row"], ["grid", "Grid"]],
    tone: "plain",
    data: () => ({
      heading: "Teams who publish every week",
      items: ["Northwind", "Harbor Health", "Fable & Co.", "Lumen", "Osprey", "Kindred"].map((name) => ({ name })),
    }),
  },
  {
    type: "features",
    name: "Features",
    about: "A few points, side by side",
    layouts: [["grid", "Columns"], ["list", "List"]],
    tone: "plain",
    data: () => ({
      heading: "Everyone gets the same tools",
      items: [
        { title: "Unlimited editors", text: "Invite the whole company. Nobody counts seats." },
        { title: "Live in a second", text: "Publish, and the page is up before you switch tabs." },
        { title: "One media library", text: "Every picture in one place, with its alt text." },
      ],
    }),
  },
  {
    type: "story",
    name: "Picture and words",
    about: "One idea, with a picture",
    layouts: [["left", "Picture left"], ["right", "Picture right"]],
    tone: "plain",
    data: () => ({
      heading: "Fix a typo from your phone",
      text: "Open the page, touch the word, change it. It takes about as long as noticing it.",
      action: { label: "See how editing works", href: "/editing" },
      picture: { src: photo(20), alt: "A magazine, pencils and a phone on a pale desk" },
    }),
  },
  {
    type: "quote",
    name: "Quote",
    about: "A customer, in their words",
    layouts: [["centre", "Centred"], ["photo", "With a photo"]],
    tone: "soft",
    data: () => ({
      quote: "We moved forty landing pages in a week, and marketing hasn’t asked a developer for a text change since.",
      name: "Ines Duarte",
      role: "Head of web, Northwind",
      picture: { src: photo(1027), alt: "A woman looking over her shoulder outdoors" },
    }),
  },
  {
    type: "plans",
    name: "Plans",
    about: "Prices, with one picked out",
    layouts: [["cards", "Cards"], ["rows", "Rows"]],
    tone: "plain",
    data: () => ({
      heading: "Pay for sites, not for people",
      featured: 1,
      items: [
        { name: "Starter", price: "$49", per: "a month", text: "One site, and everyone you want to invite.", points: ["1 site", "50 GB of media", "Email support"].map((text) => ({ text })), action: { label: "Start free", href: "/signup" } },
        { name: "Growth", price: "$199", per: "a month", text: "For teams with more than one thing to say.", points: ["5 sites", "Shared blocks", "Draft previews", "Same-day chat"].map((text) => ({ text })), action: { label: "Choose Growth", href: "/signup?plan=growth" } },
        { name: "Scale", price: "Let’s talk", per: "", text: "For companies with a security team and opinions.", points: ["Unlimited sites", "Single sign-on", "A named person"].map((text) => ({ text })), action: { label: "Talk to us", href: "/contact" } },
      ],
    }),
  },
  {
    type: "compare",
    name: "Comparison",
    about: "Every detail, line by line",
    layouts: [["table", "Table"]],
    tone: "plain",
    data: () => ({
      heading: "Every plan, line by line",
      first: "Starter",
      second: "Growth",
      third: "Scale",
      items: [
        ["Sites", "1", "5", "Unlimited"],
        ["Editors", "Unlimited", "Unlimited", "Unlimited"],
        ["Pages", "Unlimited", "Unlimited", "Unlimited"],
        ["Media storage", "50 GB", "500 GB", "Custom"],
        ["Shared blocks", "–", "Yes", "Yes"],
        ["Draft previews", "–", "Yes", "Yes"],
        ["Languages", "1", "10", "Unlimited"],
        ["History", "30 days", "1 year", "Forever"],
        ["Single sign-on", "–", "–", "Yes"],
        ["Support", "Email", "Chat, same day", "A named person"],
      ].map(([label, a, b, c]) => ({ label, a, b, c })),
    }),
  },
  {
    type: "faq",
    name: "Questions",
    about: "Answers before they ask",
    layouts: [["side", "Heading beside"], ["stack", "Stacked"]],
    tone: "plain",
    data: () => ({
      heading: "Before you ask",
      items: [
        { title: "Can I change plans later?", text: "Yes, on any day. We work out the difference and only charge that." },
        { title: "What happens when I go over?", text: "Nothing breaks. We’ll tell you a month before anything changes." },
        { title: "Do you charge for editors?", text: "Never. Invite legal, support and the freelancer who’s here for a week." },
      ],
    }),
  },
  {
    type: "cta",
    name: "Call to action",
    about: "One last push",
    layouts: [["centre", "Centred"], ["split", "Side by side"]],
    tone: "dark",
    data: () => ({
      heading: "Put your first page live today",
      text: "Fourteen days free. No card, no call.",
      primary: { label: "Start free", href: "/signup" },
    }),
  },
];

export const kindOf = (type: BlockType) => kinds.find((kind) => kind.type === type)!;
export const tones: [Tone, string][] = [["plain", "White"], ["soft", "Soft"], ["dark", "Dark"]];

export function make(type: BlockType, id: string, change: Partial<Block> = {}): Block {
  const kind = kindOf(type);
  return { id, type, layout: kind.layouts[0][0], tone: kind.tone, data: kind.data(), ...change };
}

/** What a page has besides its blocks. */
export type About = { title: string; path: string; summary: string };
export const sampleAbout: About = {
  title: "Pricing",
  path: "/pricing",
  summary: "Pay for the sites you publish, and bring as many people as you like. Plans start at $49 a month.",
};

export const samplePage: Block[] = [
  make("hero", "hero", {
    data: {
      ...kindOf("hero").data(),
      heading: "One price for the whole team",
      text: "Pay for the sites you publish. Bring as many people as you like, for as long as you like.",
      secondary: { label: "Compare plans", href: "/pricing#compare" },
    },
  }),
  make("logos", "logos"),
  make("plans", "plans", { tone: "soft" }),
  make("features", "features"),
  make("quote", "quote", { layout: "photo", tone: "dark" }),
  make("compare", "compare"),
  make("story", "story", { tone: "soft" }),
  make("faq", "faq"),
  make("cta", "cta"),
];

/** Reads and writes by path, such as "items.1.name". */
export function read(data: Data, path: string): unknown {
  return path.split(".").reduce<unknown>((now, key) => (now as Record<string, unknown> | undefined)?.[key], data);
}
export function write<T>(data: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split(".");
  const next = rest.length ? write((data as Record<string, unknown>)[key], rest.join("."), value) : value;
  if (Array.isArray(data)) return data.map((item, index) => (index === Number(key) ? next : item)) as T;
  return { ...data, [key]: next };
}
