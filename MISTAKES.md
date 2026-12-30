# Mistakes

Shared by every Aneka session. Read it before starting a round of work, and add to it when something goes wrong.

**Add an entry when** the user corrects you, a bug gets past you, or you break something for another session. Do it in the same turn as the fix. Keep it to what happened and the rule that prevents it. If the mistake is already here, sharpen its rule instead of adding a second one.

Newest first.

## Process

- **29 Dec, setup. Let backend specs into the design briefs.** The section briefs listed the auth library, file rules and server parts of tickets. → Design what people see and do. Fake the rest.
- **29 Dec, setup. Treated the Paper screens as the spec.** Planned to rebuild an agent's first pass screen by screen. → Ask whether the user has refined a design before building from it.
- **28 Dec, Write. Kept raising questions for the tech lead.** → Decide what a prototype can decide, and ask the user only what's theirs to answer.
- **28 Dec, Paper. Left the canvas hard to follow.** Screens piled up in batch order with old wireframe numbers. → Lay work out in the order someone uses the product, with clear sections, as you go.

## Design

- **29 Dec, Sign in. Drew icons Palermo already has.** The crossed-out eye, Draft, Published and the button spinner were hand-made, and a few shared icons differed from the real set. → Take every icon and spinner from https://palermo.tryprofound.com/docs/icons, and check there before drawing one.
- **29 Dec, Sign in. Kept a carousel control after the carousel was gone.** Write, Media and Posts marks floated on the dots with nothing to belong to. → When a pattern goes, remove its controls too. Don't put small text straight on a texture.
- **29 Dec, Sign in. Left a hole under the first step of the panel.** The card was sized for its biggest moment, so the smaller first one sat above dead space, and dots were cleared there too. I'd noticed it and only softened it. → Judge every step of a sequence as a full composition by itself, the first one hardest, because it's what most people see.
- **29 Dec, Sign in. Text didn't match Profound's, and the user had to ask.** Matched positions but guessed the type: Inter had no optical sizing, heading tracking was too tight, the subtitle was 13px instead of 14px. → Read type from their live page's computed styles, and compare text widths, not just positions.
- **29 Dec, Sign in. Redesigned a flow Profound already has.** Built two versions of our own, and neither matched their live screens, which is what the user wanted. → When Profound has the same screen, build theirs first, then offer changes to it.
- **28 Dec, Sign in. Changed a flow to match a reference.** Suggested one form because the storyboard had it. The user wants one step at a time. → References inform, the user's decisions win. Check `docs/decisions.md` first.
- **28 Dec, Sign in. First side panel was a static table.** The user called it very boring next to Profound's, which has motion and depth. → Look closely at how Profound's version is built before designing ours.

## UI bugs

- **30 Dec, Sign in. The language menu couldn't scroll.** It scrolled back to the picked language on every render, and my test only asked whether an option existed, not whether it was in view. → Don't scroll or focus from an inline ref, which runs on every render. Test scrolling by comparing positions.
- **28 Dec, menus. Divider touched the highlighted row.** The same bug was in three menus. → Give dividers equal space above and below, and when you fix a bug, look for it everywhere else.
