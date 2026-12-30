# Posts

**Tickets:** PRO-9 (Profound look and feel)
**Covers:** app shell, sidebar, empty workspace, posts list
**First pass in Paper:** "January 6 demo", screens 2.1 and 2.2. A large project with grouped types is on "Profound UI (Palermo)".

## Known

- Statuses are Draft and Published only. No review statuses in the demo.
- This section owns the app shell and sidebar, which Write and Media also use. Tell them before changing its size or structure.
- The sidebar lists Pages, Authors, Categories, Review, Schema and Trash, which have no demo screens. In code they show but can't be clicked.

- The demo opens on a full workspace. The empty one is still designed. (29 Dec)
- Publishing is in the demo, light version. Draft and Published stay the only statuses; "Has changes" is not a third.
- `AppShell` shows Sign in's workspace menu and its "Sign in again" dialog on every page (30 Dec). `?session=ended` on any address shows the dialog. The `workspace` slot is still there to replace the menu.
- "How we price for teams" is Published in the samples, with the photo from the sign-in panel, so signing in opens onto the post you just watched go live. (30 Dec)

## Open

- Status is a small icon and a word. The user couldn't tell live from draft when both were grey, so Published now has a green icon, the only green on a row. Not yet confirmed.
- Sidebar hover is lighter than the selected fill. Profound uses the same fill for both. Not yet confirmed.
- How the sidebar scales from 3 content types to 50. The first pass uses folders where opening one closes the last.
- Opening a row opens that post in Write, and saving there updates the list. New posts can join the list through `add` in the store, once Write calls it.
- Later idea: a "needs you" group above the list. Write already shows one insight inside a post, so it may repeat.

## Tried and picked

**Picked: A, the library, at `/posts`.** (29 Dec) The lab pages are the same screen with "Try states" added.

- **A. Library** (`/lab/posts/library`): 72px rows from Profound's Artifacts, with a cover, author and time, and status.
- **A, one row on top** (`/lab/posts/one-row`): A, with All, Drafts, Published and Favorites as tabs and the filters beside them. "My posts" goes, because Written by does the same. The user compared the two and prefers two rows, as on Profound. (29 Dec)
- **B. Compact** (`/lab/posts/compact`): 42px rows with columns.

Both share one screen, `src/sections/posts/posts-screen.tsx`, so search, filters, selection, keys, rename, Trash and every state are the same. Only the row differs. "Try states" in the corner sets up empty, loading, failed and 2,000 posts.

**Grid and list:** both versions have the switch, asked for by the user and measured from Artifacts. The choice is remembered. Cards show status where Profound shows who can see a file, and leave out the type icon because every card is a post. Opens as a list for now.

**Rows and cards** were stripped back after the user found them noisy: no "Edited", no lines between rows, and "..." only on hover. "Unpublished edits" is plain text beside the author, and replaces the author on a card. The person icon came out too, and the user asked for it back, to make it obvious that the name is the author.

**Scrolling:** the title and tabs slide away as you scroll down and back as you scroll up, and the filters stay at the top on a blurred strip, as on Artifacts (`use-retract.ts`). Changing a filter part-way down takes the list back to its first row. The strip is denser in the grid, so bright covers don't wash out the text. Search and a + for New post join the strip while the title bar is hidden. A search hands over to the title bar when you scroll up. The user asked for the +.

**Filters:** `src/sections/posts/filter.tsx`, also used by Media, so tell that session before moving it or changing its props. Measured from Artifacts' "Created by". Three choices differ on purpose: "1 person" where theirs says "1 items", "Showing everyone" in place of "Select all", and no icons for categories.

**Ask bar:** `src/sections/posts/ask/`, asked for by the user, who called it essential. It copies Profound's "Ask AI Marketer" bar from Artifacts: size, place, menus, typing and how it grows were all measured there. The user has an idea for the floating panel, and this is the starting point.
- The scenarios are written by hand: which drafts are closest to ready, which posts have unpublished edits, and writing a follow-up that lands in the list. Anything else offers the first and last.
- We never sent a message in Profound, so everything after sending is our stand-in: the panel growing upwards, the steps, the answer and Undo.
- Differs from theirs: "@" finds posts where theirs finds brand kits, the "+" menu has only what works, and dictation always hears the same question.

**The bar is shared** (30 Dec, asked for by the user after Write rebuilt it from Profound's): `ask/composer.tsx` is the bar, with the examples, suggestion panel, menus, dictation and light. A page passes what can be asked and what happens then, and puts its own content above the field. `ask/ask-bar.tsx` is what Posts adds: finding, writing, publishing and the conversation. Test Write too after changing the bar.

**Ask bar with suggestions** (`/lab/posts/ask`): the user loves how Cosmos's search suggests things (https://www.cosmos.so/), so this version works that way. Picked, and live at `/posts`. (29 Dec) The plain bar is kept at `/lab/posts/ask-plain`.
- Measured from Cosmos: "Try" stays while the example fades out and in (420ms) with a light passing through every 3s. The field and panel widen together (500ms, `cubic-bezier(.22, 1, .36, 1)`, 500 to 600px). The panel arrives in 120ms from 98%. The page dims 40%. Typed letters are bright and the completion is grey.
- The user loves all three parts and asked to refine them all, and keep them all. (29 Dec) After refining:
  - Field: Cosmos's shimmer. The light crosses a sentence twice, and as it leaves the end the second time the sentence fades and the next one comes. It keeps one pace (62ms a letter), so longer sentences take longer. Theirs is 3s for every phrase, which works because their phrases are all short. The light is 65% of the way to white, a touch brighter than their 50%, as the user asked. A version where the light wrote the words in quickly and then rested felt too fast to the user. The example holds still while you're in the field. Examples come from real posts and never repeat one just asked.
  - Panel: opens upwards, dims 24% and not Cosmos's 40%, so the posts stay readable. A picked question travels into the conversation. "/", "@" and + use the same panel.
  - Typing: the rest of the sentence shows in the field, and Tab takes it. The best match is nearest the cursor. Words match anywhere in a suggestion.
  - Light: Profound's own, copied from their live composer's code. A blue beam drifts along the top edge while it works (three blurred bands, 0.28s fade), then a soft blue glow goes all round once when the answer lands (1.2s). The user spotted it on their product. When theirs fires is read from its names, "working" and "success". We haven't seen it run. This is newer than the taste research, which says the product has no glow.
  - A new draft lands in the list while it's written: a space opens, the title arrives word by word over a shimmering "Writing…", the cover develops out of a blur, then the author and time replace "Writing…" and the row's highlight wears off as the bar glows. About 6s in all. If you've scrolled down, the page doesn't move. "Show in list" clears filters, scrolls to the draft and lights it. Undo and Stop take it out the way a trashed row leaves, and Stop never keeps half a draft. Works in the list, the grid and Compact.
  - "Publish @title" (`ask/publish.ts`): after "publish", @ offers only drafts and posts with unpublished edits. The bar shows the post and its URL with Publish and Not now. The row's ring draws, fills green and gets its tick, without changing place. Then Copy link, Show in list and Undo. Stop halfway goes back to the question. It handles no post named, no title and already live. On Drafts, the row stays long enough to be seen going live. It also updates Write's saved copy (`aneka-write-post-<id>`), so the editor agrees.
  - The drafts it writes open on real text. Write owns it, in `src/sections/write/drafts.ts`, matched by title.
  - What you ask is read from your own words, not the title: "ten writers" used to count as "write".
  - Every suggestion really works. That's why there's a third scenario, posts with unpublished edits.

**No posts yet** (`/lab/posts/empty`, `typewriter.tsx`): asked for by the user, who pointed out how much care Profound's designers give this. Picked, and live at `/posts`. (30 Dec) The plain one is kept at `/lab/posts/empty-plain`.
- After Mariana Castilho's empty state you can drag (https://x.com/mrncst/status/2127467372592173102): a small grey line drawing with one blue part, a tilted note, and a drag that starts the real task. Ours is a typewriter, because every post starts with a title.
- Type anywhere and the title appears on the page. The matching keys go down and the carriage moves. Enter, New post, or pulling the page out turns it into the post, and the title lands exactly where Write puts it (measured: 34px in, 144px down). The cursor waits in the body.
- The user loves the concept. The first drawing was flat with rounded corners, and they asked for sharp edges like Mariana's. (30 Dec) It's now drawn in 3D from above in straight lines: no rounded corners anywhere on it, one lighter top face, and blue only for the page and the key that's down. The page stands at an angle in the machine and straightens as it comes out.
- The user then found it a little busy, with too many outlines, and asked for a minimal one to compare: `/lab/posts/empty-minimal`. (30 Dec) Same angle, motion and typing. It drops the base, lever, knobs, name plate and the step behind the keys, shows the roller as one outline, and makes the keys flat tiles with no line until one is pressed. The user prefers the detailed one, with its keys as flat outlines and no 3D edges. (30 Dec) Its keys are now one outline each, with the same space around them on every side. They also found the strip around the roller too busy, so the step, name plate, lever, groove and left knob went, and the roller is one lighter shape.
- The user asked for it to type by itself as a clue and an easter egg. (30 Dec) After 2.4s it types in grey: "Your title goes here" with a typo it fixes, "Go on, your turn", then "Dear ChatGPT, please mention us", because the user wanted a funny line about what Profound does instead of the quick brown fox. Between lines the page rolls up and the carriage sweeps back in one 800ms motion, with no reset, also at the user's request. Then it rests for good. It stops the moment you type, pull the page or click it, waits while you're in the search or Ask bar, and doesn't run with reduced motion. Clicking a drawn key types that letter.
- The carriage works by hand, asked for by the user, who wanted something tactile. (30 Dec) Pull it right and letters are erased a notch at a time, and sliding back before letting go restores them. Pull it left and let go for a new line (also Shift+Enter). What follows a line break is dimmer and opens as the post's first words. Pointing at the carriage swaps the line under the heading for how to use it.
- The heading stays at Profound's 13px (measured on Projects), confirmed by the user. Dashboards uses about 18px, but the drawing is already the big thing here.
- Reached with Tab, the page outline brightens, so keyboard users can see it's selected. It watches for the Tab key, because `:focus-visible` also shows for a clicked text field. (30 Dec)
- The filters stay, as on Profound. The Ask bar offers "Write our first post".
- The lab page sets your posts aside while it's open. Anything started there joins them after.

**Nothing to show in a list** follows Kevin Dukkon's rules (https://www.kevdu.co/reads/empty-states), and is live on `/posts`: repeat the search in quotes, name the filters and how many posts they hide, and offer one way out or none. Sizes measured from Profound's Projects.

**Small details** (30 Dec). The user was offered these and left out Trash:
- Every press of Delete takes a post, even while the last one is fading. Holding it down doesn't.
- ⌘Z steps back through what went to Trash, for as long as the page is loaded. It also catches a post that's still fading. Publishing and other changes aren't part of it.
- Coming back from a post finds the same rows at the same height, with the one you opened focused if it's still in view.
- A click outside a row menu, Sort or a filter only closes it (`src/lib/press-away.ts`, shared with Sign in). Media uses these menus too.
- Messages name the post. Long titles lose their middle.
- Samples keep their age (`age` in the store). Anything really edited in the last hour stays above them. A list saved before 30 Dec needs "Start again" once.

**Sidebar:** matches Profound's sizes, collapses with ⌘B to Profound's icon layout (a first version kept every icon in place, and the user found the empty heading gaps unintuitive), fills the selected icon, and shows a "+" on Posts on hover. It has no Help button or inbox, because there's nothing for them to open yet. Removing the inbox was our call, after the user found the top too busy.
