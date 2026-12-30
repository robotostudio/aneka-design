# Mistakes

Shared by every Aneka session. Read it before starting a round of work, and add to it when something goes wrong.

**Add an entry when** the user corrects you, a bug gets past you, or you break something for another session. Do it in the same turn as the fix. Keep it to what happened and the rule that prevents it. If the mistake is already here, sharpen its rule instead of adding a second one.

Newest first.

## Process

- **30 Dec, Posts. Another section rebuilt our Ask bar from Profound's, without what the user loved in it.** I'd recorded the pick as a Posts decision, never told Write it was the one to use, and left it tied to Posts so it couldn't be reused. → When the user picks something another page could need, make it shareable, say so in `docs/decisions.md`, and message the other sessions then. Before building something another section has, look at theirs first.
- **29 Dec, Write. Broke the dev server for every section.** A CSS module used `.editor :global { … }`, which Turbopack can't read, and sign-in, posts and media all returned 500 until it was fixed. → Write `:global(.name)` around each class, and load your page straight after adding a stylesheet, before anything else.
- **29 Dec, Posts. Changed something in Profound's live account.** Clicked by screen position while the window was resizing, hit the star instead of the menu, and favorited a colleague's document. Undone straight away. → In the live product, find the element first and click that, never a position from an older screenshot.
- **29 Dec, setup. Let backend specs into the design briefs.** The section briefs listed the auth library, file rules and server parts of tickets. → Design what people see and do. Fake the rest.
- **29 Dec, setup. Treated the Paper screens as the spec.** Planned to rebuild an agent's first pass screen by screen. → Ask whether the user has refined a design before building from it.
- **28 Dec, Write. Kept raising questions for the tech lead.** → Decide what a prototype can decide, and ask the user only what's theirs to answer.
- **28 Dec, Paper. Left the canvas hard to follow.** Screens piled up in batch order with old wireframe numbers. → Lay work out in the order someone uses the product, with clear sections, as you go.

## Design

- **30 Dec, Write. Marked AI changes word by word, and the second request found nothing.** Changes were chopped into fragments around "you" and "for the", and asking for "shorter" after keeping "clearer" was a dead end. I'd only looked at the simplest edit, once. → Judge a diff on a heavy rewrite, and try two requests in a row before calling a scripted flow done.
- **30 Dec, Write. Took "a little bit" as "a lot".** The user found the URL chip a little prominent, so I removed its fill, outline and brightness together, and it became easy to miss. The content gap note had swung the same way. → For "a little", change one thing, look, and stop there.
- **30 Dec, Write. Made the feature that sells the product an unlabelled grey ring.** The user didn't notice it, and couldn't tell what it was for. → Something new has to say what it is and why it matters before anyone hovers or clicks. Save quiet icons for things people already know. Then I overcorrected and left the whole explanation open beside the text, which was too much. → Start with a few words, and keep the explanation one click away.
- **30 Dec, Write. A hover preview looked like a bug.** Hovering "Add section" drew a blue line in the post, half hidden behind the card, with nothing to say what it was. → A hover should only change the thing you're pointing at. If a preview needs explaining, or something covers it, leave it out.
- **30 Dec, Posts. Drew an illustration with rounded corners.** I'd just studied Mariana's cabinet, which is all sharp edges and seen from above, and still drew ours flat and soft. → Before drawing after a reference, write down its corners, angle, line weight and fills, and check the drawing against each one.
- **29 Dec, Posts. Changed the animation the user had just said they loved.** Asked to refine it, I replaced its slow shimmer with a quicker effect of my own, and it felt too fast. → When someone loves how something moves, keep its speed and shape, and refine what's around it. Then I copied Cosmos's number of seconds but not its rhythm, so sentences changed while the light was halfway through. Watch how the parts line up, not only how long each one takes.
- **29 Dec, Posts. Made live and draft look the same.** Both were small grey icons, for the sake of quiet, and the user couldn't tell what was live. → Quiet is for what doesn't matter. Give the one thing people look for the contrast, and check it by glancing at the whole list.
- **29 Dec, Posts. Spacing didn't match Profound's, and the user had to point it out.** I matched the row's height and radius, but guessed how the toolbar lines up with it and the gaps between things. I called it a match without comparing. → Read the position of every part on both pages at the same window width, and compare the numbers before saying it matches.
- **28 Dec, Sign in. Changed a flow to match a reference.** Suggested one form because the storyboard had it. The user wants one step at a time. → References inform, the user's decisions win. Check `docs/decisions.md` first.
- **28 Dec, Sign in. First side panel was a static table.** The user called it very boring next to Profound's, which has motion and depth. → Look closely at how Profound's version is built before designing ours.

## UI bugs

- **30 Dec, Write. Leaving a post too quickly blanked its row in the list.** Opening another post swaps the shared state before the old post has finished closing, so its last save wrote the new post's title into the old row. The selection menu also stayed hidden after asking the AI bar and clicking back into the text. A review bot found both. → When one store serves whichever post is open, check it's still yours before writing. Test leaving halfway: while saving, offline, and with Back. For anything a click turns on, click away and try again.
- **29 Dec, Write. Fast typing after Enter landed in the wrong field.** The editor's focus command waits a frame. → When a key moves the cursor, focus straight away, and test by typing without a pause.
- **29 Dec, Posts. Filtering to a short list made the header jump.** I'd only tried a filter that left a long list, then said the filters stay put. Scroll anchoring and the shorter page both moved the scroll, which read as scrolling up. → Test anything tied to scrolling with one result and with none, and turn off `overflow-anchor` where a list changes under a sticky bar.
- **28 Dec, menus. Divider touched the highlighted row.** The same bug was in three menus. → Give dividers equal space above and below, and when you fix a bug, look for it everywhere else.
