# Mistakes

Shared by every Aneka session. Read it before starting a round of work, and add to it when something goes wrong.

**Add an entry when** the user corrects you, a bug gets past you, or you break something for another session. Do it in the same turn as the fix. Keep it to what happened and the rule that prevents it. If the mistake is already here, sharpen its rule instead of adding a second one.

Newest first.

## Process

- **30 Dec, Posts. Broke every page on the dev server for about a minute.** The layout imported a constant from a file that also uses React hooks, and server files can't. Types passed, so I only saw it when loading the pages. → After touching `layout.tsx` or anything in `src/components`, load a page from every section before the next step. Types don't catch this.
- **30 Dec, Posts. Another section rebuilt our Ask bar from Profound's, without what the user loved in it.** I'd recorded the pick as a Posts decision, never told Write it was the one to use, and left it tied to Posts so it couldn't be reused. → When the user picks something another page could need, make it shareable, say so in `docs/decisions.md`, and message the other sessions then. Before building something another section has, look at theirs first.
- **29 Dec, Posts. Changed something in Profound's live account.** Clicked by screen position while the window was resizing, hit the star instead of the menu, and favorited a colleague's document. Undone straight away. → In the live product, find the element first and click that, never a position from an older screenshot.
- **29 Dec, setup. Let backend specs into the design briefs.** The section briefs listed the auth library, file rules and server parts of tickets. → Design what people see and do. Fake the rest.
- **29 Dec, setup. Treated the Paper screens as the spec.** Planned to rebuild an agent's first pass screen by screen. → Ask whether the user has refined a design before building from it.
- **28 Dec, Write. Kept raising questions for the tech lead.** → Decide what a prototype can decide, and ask the user only what's theirs to answer.
- **28 Dec, Paper. Left the canvas hard to follow.** Screens piled up in batch order with old wireframe numbers. → Lay work out in the order someone uses the product, with clear sections, as you go.

## Design

- **30 Dec, Posts. Drew an illustration with rounded corners.** I'd just studied Mariana's cabinet, which is all sharp edges and seen from above, and still drew ours flat and soft. → Before drawing after a reference, write down its corners, angle, line weight and fills, and check the drawing against each one.
- **29 Dec, Sign in. Drew icons Palermo already has.** The crossed-out eye, Draft, Published and the button spinner were hand-made, and a few shared icons differed from the real set. → Take every icon and spinner from https://palermo.tryprofound.com/docs/icons, and check there before drawing one.
- **29 Dec, Sign in. Kept a carousel control after the carousel was gone.** Write, Media and Posts marks floated on the dots with nothing to belong to. → When a pattern goes, remove its controls too. Don't put small text straight on a texture.
- **29 Dec, Sign in. Left a hole under the first step of the panel.** The card was sized for its biggest moment, so the smaller first one sat above dead space, and dots were cleared there too. I'd noticed it and only softened it. → Judge every step of a sequence as a full composition by itself, the first one hardest, because it's what most people see.
- **29 Dec, Sign in. Text didn't match Profound's, and the user had to ask.** Matched positions but guessed the type: Inter had no optical sizing, heading tracking was too tight, the subtitle was 13px instead of 14px. → Read type from their live page's computed styles, and compare text widths, not just positions.
- **29 Dec, Sign in. Redesigned a flow Profound already has.** Built two versions of our own, and neither matched their live screens, which is what the user wanted. → When Profound has the same screen, build theirs first, then offer changes to it.
- **29 Dec, Posts. Changed the animation the user had just said they loved.** Asked to refine it, I replaced its slow shimmer with a quicker effect of my own, and it felt too fast. → When someone loves how something moves, keep its speed and shape, and refine what's around it. Then I copied Cosmos's number of seconds but not its rhythm, so sentences changed while the light was halfway through. Watch how the parts line up, not only how long each one takes.
- **29 Dec, Posts. Made live and draft look the same.** Both were small grey icons, for the sake of quiet, and the user couldn't tell what was live. → Quiet is for what doesn't matter. Give the one thing people look for the contrast, and check it by glancing at the whole list.
- **29 Dec, Posts. Spacing didn't match Profound's, and the user had to point it out.** I matched the row's height and radius, but guessed how the toolbar lines up with it and the gaps between things. I called it a match without comparing. → Read the position of every part on both pages at the same window width, and compare the numbers before saying it matches.
- **28 Dec, Sign in. Changed a flow to match a reference.** Suggested one form because the storyboard had it. The user wants one step at a time. → References inform, the user's decisions win. Check `docs/decisions.md` first.
- **28 Dec, Sign in. First side panel was a static table.** The user called it very boring next to Profound's, which has motion and depth. → Look closely at how Profound's version is built before designing ours.

## UI bugs

- **30 Dec, Sign in. The language menu couldn't scroll.** It scrolled back to the picked language on every render, and my test only asked whether an option existed, not whether it was in view. → Don't scroll or focus from an inline ref, which runs on every render. Test scrolling by comparing positions.
- **29 Dec, Posts. Filtering to a short list made the header jump.** I'd only tried a filter that left a long list, then said the filters stay put. Scroll anchoring and the shorter page both moved the scroll, which read as scrolling up. → Test anything tied to scrolling with one result and with none, and turn off `overflow-anchor` where a list changes under a sticky bar.
- **28 Dec, menus. Divider touched the highlighted row.** The same bug was in three menus. → Give dividers equal space above and below, and when you fix a bug, look for it everywhere else.
