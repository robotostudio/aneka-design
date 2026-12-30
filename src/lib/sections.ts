export type Iteration = { name: string; href: string; note?: string };

export type Section = {
  id: string;
  title: string;
  href: string;
  scope: string;
  /** Newest first. Add one for each direction worth comparing. */
  iterations: Iteration[];
};

export const sections: Section[] = [
  {
    id: "sign-in",
    title: "Sign in",
    href: "/sign-in",
    scope: "Sign in, forgotten password, invite, sign out",
    iterations: [],
  },
  {
    id: "posts",
    title: "Posts",
    href: "/posts",
    scope: "App shell, sidebar, empty workspace, posts list",
    iterations: [
      {
        name: "No posts yet, minimal",
        href: "/lab/posts/empty-minimal",
        note: "The same typewriter with as few lines as it needs",
      },
      {
        name: "No posts yet, a typewriter",
        href: "/lab/posts/empty",
        note: "The pick, now on Posts. Type a title and pull the page out to start",
      },
      {
        name: "No posts yet, plain",
        href: "/lab/posts/empty-plain",
        note: "An icon, a line and a button, before the typewriter",
      },
      {
        name: "Ask bar with suggestions",
        href: "/lab/posts/ask",
        note: "The pick, now on Posts. Offers things to ask, after Cosmos's search",
      },
      {
        name: "Plain Ask bar",
        href: "/lab/posts/ask-plain",
        note: "Profound's bar as it is, before suggestions",
      },
      {
        name: "A, one row on top",
        href: "/lab/posts/one-row",
        note: "Tabs and filters share a row. Not picked: two rows work better",
      },
      {
        name: "B. Compact",
        href: "/lab/posts/compact",
        note: "One line a post, with columns to scan",
      },
      {
        name: "A. Library, with states to try",
        href: "/lab/posts/library",
        note: "The pick, plus empty, loading, failed and 2,000 posts",
      },
    ],
  },
  {
    id: "write",
    title: "Write",
    href: "/write",
    scope: "New post, editor, saving, URL",
    iterations: [
      {
        name: "The pricing post, with states to try",
        href: "/lab/write/insight",
        note: "The pick, plus offline, failed saves and a messy paste. Starts with a content gap",
      },
      {
        name: "Without the content gap",
        href: "/lab/write/documents",
        note: "The same editor, before the chip was added",
      },
    ],
  },
  {
    id: "media",
    title: "Media",
    href: "/media",
    scope: "Library, upload, file details, picker inside a post",
    iterations: [],
  },
];
