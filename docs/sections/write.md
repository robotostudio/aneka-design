# Write

**Tickets:** PRO-12 and PRO-11 (title and URL), PRO-6 (rich text, using Tiptap), PRO-13 (several people editing at once, desired but not required)
**Covers:** new post, the editor, saving, URL
**First pass in Paper:** "January 6 demo", screens 3.1 to 3.3

## Known

- A post is a document you write in, not a form.
- Nothing is saved until the first letter, so closing a blank post leaves nothing behind.
- "/" opens a menu: image, video, heading, lists, quote, table, code.
- States in the first pass: saved, couldn't save, offline, changing the URL, URL already used, unsafe link.
- Adding media uses the picker that Media owns. Agree how it opens and what it returns with that session.

- Profound's Documents editor is also built on Tiptap. Sizes and spacing in `write.module.css` are measured from it.

## Open

- Another person in the post. Not designed yet.
- The storyboard at https://doop.design/c/6jlpL9N-Kl shows a fuller version of this flow, including a publish panel.

## Tried and picked

- **Documents match** (`/lab/write/documents`, 29 Dec). The user picked it, and it has been live at `/write` since 30 Dec, with the content gap chip. The lab page is the same editor without the chip.
  - Kept from Documents: the header, fixed toolbar, selection menu, outline at the side, column and type.
  - Added: URL under the title, a save state in place of "Edited 19h ago", Publish in place of Share, alt text and caption on the image, a notice saying what a paste kept.
  - Left out: the AI bar, suggesting mode, comments, underline, highlight, alignment, to-do lists and charts.
  - On the lab pages only, "Try states" at the bottom left sets up offline, failed saves, a sample post and a messy paste. It isn't part of the design.
  - Reworked after `docs/research/profound-taste.md` (29 Dec, the user said yes to all six):
    - A blank page is only the title. The URL and prompt appear once you type one.
    - One undo history for title, URL and body. They're all part of the same document (`details.ts`).
    - Menus open at once, hover has no fade, and the menu shadow is Profound's (`--shadow-menu`).
    - The publish panel keeps its top edge, mark and URL still. Only the words and the bottom edge change.
    - Images resize from either side, by mouse or arrow keys, and one resize is one undo.
    - Tooltips wait 300ms, then are instant between neighbours. Add `data-tip` and `data-keys` to any control.
  - Without `?post`, every visit is a new blank post. It joins the posts list with its first letter. `?post=<id>` opens a row. Saving, publishing or leaving updates that row. Drafts written by the Ask bar in Posts open on real text, matched by title (`drafts.ts`). The pricing, December, onboarding and Northwind posts have real text too, matched by id. The onboarding guide stops before its ending on purpose. Other posts have stand-in text.
  - "/" and the toolbar open Media's picker for images and video. The post keeps the file's id, plus its own alt text and caption. The user hasn't reviewed the picker yet.
  - Files dropped or pasted into the text join the library too (30 Dec, the user's decision), through `addDropped` in `media/store.ts`. The picture shows at once and sharpens as it uploads, with Try again if the connection drops. A dropped file lands above or below the paragraph under the pointer. Older posts can still have an `imageId`, which `images.ts` reads.
- **A press outside a pop-up only closes it** (30 Dec, the user's decision, as in the rest of the app). Covers text style, link, URL, publish, alt text and content gap, through `closeOnPressAway` in `menu.tsx`. In the text it also gives the post its focus back, with the cursor and selection where they were, so typing carries on. A changed URL is still kept. The exception is the publish panel once the post is live: `usePopover(true)` lets that click through.
- **A refresh keeps your place** (30 Dec, approved by the user). `return-point.ts` brings back the cursor and the line you were on, even while pictures above it load. Only after a refresh: opening a post from the list starts at the top.
- **Logging out with unsaved words** (30 Dec, approved by the user). `write-screen.tsx` tells the shared session (`sign-in/session.ts`) when saving has failed or you're offline with words waiting, so logging out asks first. A save that's on its way doesn't count.
- **URL field** (30 Dec, in both versions). The user asked for one you can't get wrong, based on research, without inventing problems. Part of `/write`.
  - Research: WordPress, Ghost, Webflow, Sanity, Contentful, Framer, Shopify, HubSpot, Squarespace and Wix. People get hurt in three places: a live URL changes and old links die, a draft's URL sticks on old words, and a surprise "-2". We found no CMS that names the post in the way.
  - The full address and a pencil always show under the title, on a soft fill with no outline. The user found an outlined chip a bit prominent, and plain text too easy to miss. The editor opens below it, so nothing moves.
  - It follows the title until someone changes it or the post is live. Emptying it, or "Use title", makes it follow again.
  - A taken URL gets the next free one, and says which post has the first. By hand, it names the post, links to it and offers a free one.
  - Changing a live URL keeps the old one working, with nothing to tick. `published.from` holds the older ones. Always publish through `publishedAs` in `store.ts`, or they're lost.
  - Cleaning: a pasted link keeps its last part, every script is kept, ß and ø become letters, & becomes "and", and long ones end on a whole word.
  - Left out on purpose: SEO scores, removing small words, a redirect manager, URL history, and turning Japanese or Arabic into Latin letters.
- **AI Marketer bar** (30 Dec). Picked: one at a time, live at `/write`. The user asked for a floating AI bar in the editor, then to explore what more it can do and refine how changes are shown, kept and discarded, before it goes on `/write`.
  - It's the bar from Posts, `Composer` in `posts/ask/composer.tsx`. The user wants that one on every page (30 Dec). `ai-bar.tsx` only adds what a post needs: ideas that suit the open post, selected words as a chip, and the review. Changes to the bar itself go through the Posts session.
  - Also from Profound's Documents: AI Marketer at the end of the selection menu.
  - Their docs say AI edits are suggestions an editor approves or rejects. They don't show them, and we haven't seen them, so everything about the marks and the review is ours.
  - Three ways to review, same bar (`view` in `ai-bar.tsx`):
    - `/lab/write/ask-step`: one at a time. The bar says "1 of 3", the rest of the post dims, ↑↓ move, ↵ keeps, ⌫ discards. The pick.
    - `/lab/write/ask-clean`: reads as if it's done, with Before and After. Kept or discarded as a whole.
    - `/lab/write/ask`: everything marked up, with a tick and cross beside each.
  - In all three: a light passes over each paragraph as it's read, old words are crossed out by a line that draws itself, new ones follow, and kept words fade from green while the text below glides closed. The keys work when nothing is typed.
  - Changes a word or two apart are marked as one phrase (`joined` in `edits.ts`).
  - Undo brings back the suggestion too, from the bar or with ⌘Z. Asking for the same thing again gives another version where one is written.
  - Content gap has "Draft it". What only the writer knows is left as a [blank], selected and ready to type over. The chip says "Answered" once it's filled in.
  - Nothing in the post changes until it's kept. Suggestions are drawn over the text (`ai/suggestions.ts`), so they're never saved or published by accident.
  - It knows seven things, written by hand in `ai/phrases.ts` and `insight.ts`, and only offers the ones that work on the open post. Quotes, headings, tables and code are left alone.
  - Left out: "@" for brand kits. Ideas not built: a check before publishing, a list turned into a table, alt text for every image.
- **With a Profound insight** (`/lab/write/insight`, 29 Dec). The same editor with one addition. Picked, and part of `/write` since 30 Dec. The lab page starts on the pricing post and keeps its own draft.
  - Reworked on 30 Dec. The user said the first version, a grey dashed ring, didn't catch attention or say what it was for.
  - The idea, in Profound's terms: people ask AI questions, and answers cite the posts that cover them. The note shows a real question, how many of 20 answers cover it, and that none cite you.
  - The rule: it starts as one small labelled chip, "Content gap" (Profound's own term), beside its section. The note opens on click. The user liked the note but found it too much as the starting state, so the open margin note and the toolbar message both went.
  - The chip rests in a softer take on Profound's blue tag. The user asked for both the glow and the resting fill to come down. It makes one entrance, when it's properly in view: the bolt draws and fills, the chip opens to its name, and the blue light passes through. Then it stays still. With under 132px of margin it sits on the heading's line.
  - "Answer it here" adds the question as a heading, with a prompt under it. Once the post answers it, the chip says "Answered" and leaves.
  - How Profound does it (checked 30 Dec, after building ours): no gap suggestions inside the editor that we could find. AI Marketer has a "Find content gaps" prompt and lists opportunities to track or archive. Content optimization writes a separate report. In Documents, AI Marketer can leave comments when asked, which is the closest pattern to ours.
  - The numbers are sample data. The check is real, and knows two topics: pricing (yearly billing) and moving a site (old links).
