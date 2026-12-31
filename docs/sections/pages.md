# Pages

**Tickets:** none in the January 6 milestone, but the user is aiming to have it in the demo (30 Dec).
**Covers:** the pages list, and building a page from blocks (the page builder)

## In Paper

File: https://app.paper.design/file/01MAXKACS1GSRBHAN8EFCHCM9Z

- **"Page builder experiment"** (`/Pb7`): the live experiments, and the main input. Round 1 is Build on the page, Add a block, Page settings. Round 2 (v2.1 to v2.7) is Just the page, Select a block, Block settings, Add a block, Blocks list, Page settings, Sidebar open, plus a board of menus and states. Someone may still be working here, so read it and don't edit it.
- **"Profound UI (Palermo)"** (`/Pd4`): an agent's first pass, not refined by the user. 1.1 Pages list and states, 2.1 Page editor (fields and blocks), 2.2 Links and shared blocks, 2.3 Preview, 2.4 Edit conflict.
- **"Research"** (`/Pc6`): nine sign-in screenshots, nothing about pages.
- A teammate left two comments on 2.1 Page editor (28 Dec): "Needs to be a modal/nested page" and "Really go from the drawing board as to how the experience should be".

## Known

- A post is a document you write in. A page is fields and blocks, so it needs its own editor. The user agreed to keep that difference (28 Dec).
- Pages sits below Posts in the sidebar, and can't be clicked yet. The sidebar belongs to Posts, so ask that session to link it.
- Things to reuse before building anything new: the posts list, Media's picker, Write's text tools and URL field, and the AI Marketer bar (`Composer`).

- `docs/research/pages.md` (30 Dec) covers the experiments, the older screens, what the other sections have, and how other builders work.
- The experiments don't draw an empty page, phone width, images, button links, shared blocks, long pages or errors. Shared blocks are only on 2.2.
- Write's URL field, Publish button and save state read the open post, and its URLs start with `/blog/`. Agree with that session before reusing them.
- The AI Marketer bar sits bottom centre, where the experiments put their "+" and block tray.

## Open

- What else enterprise needs here: locked blocks, roles, required fields, languages, comments. None is designed.

- "Modal/nested page": the user thinks they probably means showing that blocks hold fields inside fields. So far that's plans, questions and rows, edited in place. Anything deeper isn't designed.
- How much a marketer can change in a block: only words, pictures and set options, or the look too. And whether "Create a new block" is for them.
- Whether shared blocks are in the first round.
- Not built yet: a social image, checks on the URL, the pages list, a link into the builder from anywhere, shared blocks, bold and links inside text, hiding a block, touch.

## Tried and picked

Nothing picked yet. The user chose to start with A (30 Dec). Round 1 is the pattern everyone has used for years, and it isn't intuitive. What they want solved: blocks have to be visual, because fields and tiny thumbnails don't tell you what you'll get.

**A. On the page** (`/lab/pages/on-page`, 30 Dec). First version, not reviewed. The code is in `src/sections/pages`.

- The page is drawn at its true width (1280, 820 or 390) and scaled to fit, so it works at any window size, with the sidebar open too. Phone and tablet are real layouts, and you can edit in them.
- **The page stays still** (30 Dec). The user liked it but found it jumpy, always moving, and easy to get lost in. What we changed, and the rules now:
  - Nothing zooms or re-centres by itself. The page moves only as far as it must to show something, and a long way is cut short, so only the last 90px moves. Moving a block one place used to slide the page about 2,000px with two zooms. Now it's 0 to 230px and no zoom.
  - Dragging at full size leaves the page alone. A small real copy goes with the pointer, a line shows where it lands, and the copy says "After plans". Only Arrange still moves the blocks themselves.
  - Trying a block or a whole page takes a click or an arrow key, not a hover. The rest of the page dims and "Add block" keeps it. This replaces hover to try.
  - Changes fade in. Blocks don't fly past each other.
  - Hover shows less: tools for a plan only on the one you've clicked into, one "+" on the picked block, and a wait before "on every page".
  - The side panel is one fixed frame. Plans open in place in their list, so the block's other fields stay in view.
  - A line per block at the left edge shows where you are. Point at it for names, click to go. Same idea as Write's outline.
  - Writing a page ends with a cut to the top, not a long scroll.
- **Adding:** "+" on a block's edges opens a space in the page, and the real block stands in it at full size. The panel is only names. Click or ↑↓ to try each one, then "Add block", ↵ or a click on the block itself to keep it. It arrives filled in, with its first words selected.
  - A click on the page while you're trying one only puts it away. It doesn't also pick the block underneath. (30 Dec)
- **Arrange** shows the same page from further away, in place of a list of blocks.
- **One press, three meanings:** a click on words types, a click elsewhere picks the block, and moving drags it from anywhere. Once you're typing, the mouse belongs to the text.
- Esc leaves the words, then the block. ↑↓ picks another, ⌥↑↓ moves, ⌫ removes, ⌘D copies. Enter goes to the next words.
- With the arrows, the block you move stays under the pointer and its neighbour goes past.
- The pill sits in the block's own top margin, so it doesn't cover content. It stays in view on tall blocks. On a very small page it can touch the heading.
- **Fields at the side** (30 Dec, asked for by the user, after the Paper experiments). Every word, link, picture and alt text of the picked block, then layout and background. "Fields" in the header hides them, and the page takes the space. It starts open, and remembers if you close it. The user left that choice to us (30 Dec).
  - The two sides stay in step. Clicking words on the page lights their field, and being in a field lights its words on the page.
  - Plans, points, questions and rows are a list you can drag. Opening one shows its own fields right under its row. Clicking a plan's words on the page opens it there too. This is our answer to the teammate's "nested".
  - The URL field is a simple one, not Write's.
- **Structure** (30 Dec, asked for by the user: a traditional, nested way to see everything, with enterprise first). The field panel has two tabs. "Block" is the picked one. "Structure" is the whole page as a tree: the page's own fields, then every block, the lists inside it, and every field, edited in place. It also shows when nothing is picked.
  - It goes as deep as the content does. The sample has four levels: Plans, Growth, What's included, one line.
  - Several blocks can be open at once, with Open all and Close all. Closed rows show the block's heading, so two of the same kind can be told apart, and how many blanks are left.
  - "Find a field or words" searches labels and content, and leaves only what matches, still editable.
  - Picking a row shows the block on the page. Picking on the page opens its row, and closes the last one it opened by itself. Working in the tree keeps you in the tree, and the choice is remembered.
  - Rows drag to reorder. Keys: ↑↓ between rows, → and ← open and close, ⌥↑↓ moves a block.
  - The panel can be made wider, 272 to 520px, by its left edge. Double-click resets it.
  - Not there yet: collapsing what's inside by level, selecting several blocks, and who may edit what.
- A button shows where it goes while you edit it. Plans, questions and rows have their own small tools.
- The outline is blue with a white line inside, so it shows on any brand's colours.
- Header and footer say they're on every page.
- Publish has no panel yet, unlike Write.

**A new page** (`/lab/pages/new`, 30 Dec). First version, not reviewed. Same builder, starting empty. The bar is also on `/lab/pages/on-page`.

- **Start from** shows a whole page at full size when you click its name: a copy of Pricing, a landing page, a customer story or an event. "Use this page" makes it yours. Same idea as adding a block.
- **Describe it** in the AI Marketer bar, the shared `Composer`. The title and URL fill in first, then real blocks arrive one at a time, with the page drawn at half size so the earlier ones stay in view. It ends at the top, full size. About 8 seconds for six blocks.
- Three requests are written by hand in `starts.ts`: leaving WordPress, an open day, a Northwind story. Anything else gets a landing page with its subject on top and blanks for the rest.
- **Blanks.** Facts it can't know are in [brackets], marked yellow over the text. The bar counts them and takes you to each, ready to type over. Publish waits until they're filled.
- Stop keeps the blocks that have arrived. Undo takes the whole page back in one step.
- On a page with blocks, the bar adds, moves, restyles and removes them ("Move the quote under the hero"). It says so when it can't do something, and offers what it can.
- The URL follows the title until someone changes it or the page is live.

Other directions, not built: **B. Two distances** (Arrange borrows its far view) and **C. Outline and page**.
