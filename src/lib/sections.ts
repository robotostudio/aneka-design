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
    scope: "Sign in, forgotten password, invite, sign out",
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
        name: "Sign out and session ended",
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
    iterations: [],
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
