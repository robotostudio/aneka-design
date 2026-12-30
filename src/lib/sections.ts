export type Iteration = { name: string; href: string; note?: string };

export type Section = {
  id: string;
  title: string;
  href: string;
  scope: string;
  /** Other places the picked design starts from. Always shown, so keep it to one or two. */
  starts?: Iteration[];
  /** The rest of the picked design's screens. Folded away on the index. */
  screens?: Iteration[];
  /** Newest first. Add one for each direction worth comparing. Folded away on the index. */
  iterations: Iteration[];
};

export const sections: Section[] = [
  {
    id: "sign-in",
    title: "Sign in",
    href: "/sign-in",
    scope: "Sign in, forgotten password, invite, log out",
    starts: [
      {
        name: "Join from an invite",
        href: "/sign-in/invite-email",
        note: "Starts at the email",
      },
    ],
    screens: [
      { name: "Invite", href: "/sign-in/invite", note: "Name first, then password" },
      {
        name: "Invite expired",
        href: "/sign-in/invite-expired",
        note: "An invite that's old or already used",
      },
      { name: "Reset email", href: "/sign-in/reset-email", note: "The email with the link" },
      { name: "New password", href: "/sign-in/new-password", note: "Where the reset link lands" },
      {
        name: "Link expired",
        href: "/sign-in/link-expired",
        note: "A reset link that's old or already used",
      },
    ],
    iterations: [
      {
        name: "Panel: three cards",
        href: "/lab/sign-in/cards",
        note: "The earlier panel, with cards that slide",
      },
      {
        name: "Log out and session ended",
        href: "/lab/sign-in/session",
        note: "The workspace menu, and signing in again without losing your page",
      },
      {
        name: "Invite, Stack style",
        href: "/lab/sign-in/invite-stack",
        note: "The password opens beneath the name",
      },
      {
        name: "Swap in place",
        href: "/lab/sign-in/swap",
        note: "The password takes the email's spot, button beside it",
      },
      {
        name: "Stack",
        href: "/lab/sign-in/stack",
        note: "The email stays and the password opens beneath it",
      },
    ],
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
    iterations: [],
  },
  {
    id: "media",
    title: "Media",
    href: "/media",
    scope: "Library, upload, file details, picker inside a post",
    iterations: [],
  },
];
