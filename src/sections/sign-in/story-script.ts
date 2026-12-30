/** The panel's story, written out frame by frame: one post, from first word to published. */

export type Beat = "write" | "media" | "posts";

export type Frame = {
  beat: Beat;
  title: string;
  body: string;
  /** The status at the end of the toolbar. It says what's happening, one thing at a time. */
  note: string;
  /** Undefined until there's a place for the picture. Then 0 to 1 as it uploads. */
  upload?: number;
  /** The rows under the post, once it joins the list. */
  listed: boolean;
  published: boolean;
  /** Nothing is mid-change here, so the story can stop on it. */
  rest?: boolean;
  ms: number;
};

const title = "How we price for teams";
export const body =
  "One price, however many people write. You pay for the sites you publish, not for seats.";

const blank: Frame = {
  beat: "write",
  title: "",
  body: "",
  note: "",
  listed: false,
  published: false,
  ms: 900,
};

/** Uneven on purpose. People pause between words and rush the middles. */
function pace(text: string, i: number, base: number) {
  const letter = text[i];
  if (letter === " ") return base * 1.7;
  if (letter === "," || letter === ".") return base * 5;
  return base * (0.7 + ((i * 7) % 5) * 0.16);
}

function type(
  text: string,
  base: number,
  frame: (typed: string) => Omit<Frame, "ms">,
): Frame[] {
  return Array.from(text, (_, i) => ({
    ...frame(text.slice(0, i + 1)),
    ms: pace(text, i, base),
  }));
}

const typingTitle = (typed: string) => ({ ...blank, title: typed });
const slip = "How we prcie";
const kept = "How we pr";

const written: Frame = { ...blank, title, body, note: "Saved", rest: true, ms: 1500 };
const attached: Frame = { ...written, beat: "media", upload: 1, ms: 1900 };
const listed: Frame = { ...attached, beat: "posts", note: "", listed: true, rest: false, ms: 1500 };

const uploading = Array.from({ length: 15 }, (_, i): Frame => {
  const upload = (i / 14) ** 1.3;
  return {
    ...attached,
    upload,
    note: `Uploading · ${Math.round(upload * 100)}%`,
    rest: false,
    ms: 110,
  };
});

export const story: Frame[] = [
  { ...blank, rest: true },
  // One small slip, noticed and fixed.
  ...type(slip, 82, typingTitle).map((f, i) => (i === slip.length - 1 ? { ...f, ms: 260 } : f)),
  ...["How we prci", "How we prc", kept].map((typed) => ({ ...typingTitle(typed), ms: 75 })),
  ...type(title.slice(kept.length), 82, (typed) => typingTitle(kept + typed)),
  { ...typingTitle(title), ms: 320 },
  ...type(body, 21, (typed) => ({ ...typingTitle(title), body: typed })),
  { ...written, note: "Saving", rest: false, ms: 650 },
  written,
  { ...attached, upload: 0, note: "Uploading · 0%", rest: false, ms: 500 },
  ...uploading,
  attached,
  listed,
  { ...listed, published: true, rest: true, ms: 4200 },
];
