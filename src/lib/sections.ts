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
