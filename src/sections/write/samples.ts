import type { Post as Row } from "@/sections/posts/store";
import { bullets, h, p, quote, table } from "./blocks";
import { wordsFor } from "./drafts";
import type { Post, Published } from "./store";
import { slugify } from "./url";

export const samplePost: Post = {
  title: "How we price for teams",
  slug: "how-we-price-for-teams",
  slugTouched: false,
  body: {
    type: "doc",
    content: [
      p("Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats before inviting someone new."),
      h(2, "One price for the whole team"),
      p("Every plan has unlimited editors. You pay for the sites you publish, not for the people who write them."),
      bullets("Invite a freelancer for a week", "Let legal read a draft", "Give support a way to fix a typo"),
      h(2, "What each plan includes"),
      table(["Plan", "Sites", "Price"], ["Starter", "1", "$49 a month"], ["Growth", "5", "$199 a month"]),
      h(3, "When you outgrow a plan"),
      p("We'll tell you a month before anything changes, and you can move back down whenever you like."),
      quote("We stopped asking who really needs an account."),
    ],
  },
};

/** The posts list has no body text, so posts without any get a stand-in that says so. */
function bodyFor(row: Row): Post["body"] {
  const { title, slug } = row;
  if (slug === samplePost.slug) return samplePost.body;
  if (!title) return { type: "doc", content: [{ type: "paragraph" }] };
  return {
    type: "doc",
    content: wordsFor(row) ?? [
      p("This is sample text, standing in for the words of this post."),
      p("The title, URL and status come from the posts list. Edit anything here, and the list keeps up."),
    ],
  };
}

export function openRecord(row: Row): { first: Post; published?: Published } {
  const { title, slug, status, edited, at } = row;
  const body = bodyFor(row);
  // A duplicate starts as "…-copy". Nobody chose that, so it should follow the new title.
  const copied = slug.endsWith("-copy");
  // The list shortens long URLs. That isn't someone choosing their own.
  const post: Post = { title, slug, slugTouched: !slugify(title).startsWith(slug) && !copied, body };
  if (status !== "published") return { first: post };
  // A live post with edits is one paragraph ahead of what readers see.
  const live = edited ? { ...body, content: body.content?.slice(0, -1) } : body;
  return { first: post, published: { title, slug, body: live, at } };
}

const chart = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 640"><rect width="1440" height="640" fill="#1f2a37"/><g fill="#54a2ff"><rect x="220" y="400" width="140" height="120" rx="12" opacity=".45"/><rect x="430" y="330" width="140" height="190" rx="12" opacity=".6"/><rect x="640" y="250" width="140" height="270" rx="12" opacity=".75"/><rect x="850" y="190" width="140" height="330" rx="12" opacity=".9"/><rect x="1060" y="120" width="140" height="400" rx="12"/></g></svg>`,
)}`;

/** The kind of markup Google Docs really puts on the clipboard. */
export const googleDocsPaste = `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-4f1c"><h1 dir="ltr" style="line-height:1.38;margin-top:20pt"><span style="font-size:20pt;font-family:Arial;color:#000000">What we heard from customers</span></h1><p dir="ltr" style="line-height:1.38"><span style="font-size:11pt;font-family:Arial;color:#434343;background-color:#fff2cc">We spoke to 40 teams in November. </span><span style="font-size:11pt;font-family:Arial;font-weight:700">Three things kept coming up.</span></p><br><ul style="margin-top:0"><li dir="ltr" style="list-style-type:disc;font-size:11pt"><p role="presentation"><span style="font-family:Arial">Counting seats slows people down</span></p></li><li dir="ltr"><p role="presentation"><span style="font-family:Arial">Nobody reads a </span><a href="https://example.com/pricing"><span style="color:#1155cc;text-decoration:underline">long pricing page</span></a></p></li><li dir="ltr"><p role="presentation"><span style="font-family:Arial;font-style:italic">Surprises on an invoice end contracts</span></p></li></ul><br><p dir="ltr"><span><img src="${chart}" width="602" height="267" /></span></p><h2 dir="ltr"><span style="font-size:16pt;font-family:Arial">What we changed</span></h2><table style="border:none"><colgroup><col width="300"><col width="300"></colgroup><tbody><tr><td><p><span style="font-weight:700">Before</span></p></td><td><p><span style="font-weight:700">Now</span></p></td></tr><tr><td><p><span>Price per seat</span></p></td><td><p><span>Price per site</span></p></td></tr></tbody></table><br></b>`;
