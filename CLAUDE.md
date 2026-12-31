@AGENTS.md
@docs/decisions.md
@MISTAKES.md

# Aneka design

Aneka is the CMS we're designing for Profound. This repo is where we design it, in code, for the January 6, 2027 demo. It's a frontend prototype, on the web because that's the closest medium to the real thing.

## What matters

- Make it work in the browser: typing, clicking, dragging, keyboard, motion, loading and errors should all feel real.
- Fake everything behind the screen. Use sample data, browser storage and timers. No auth, database, API or real upload.
- Backend specs don't drive the design. Don't research them, plan around them, or ask the user about them. If a rule shapes what people see, such as a file being too big, pick something sensible and fake it.
- Linear tickets say which features the demo needs. Take the user-facing part and skip the technical part.

The user leads the design of each section: research, ideas, then iterations until something is good. The screens in Paper are an agent's first pass that the user hasn't refined. Use them as input, not as a spec.

## Sections

One Claude session per section, all in this one checkout on one dev server (http://localhost:3000).

| Section | Session | Owns |
|---|---|---|
| Sign in | `aneka-sign-in` | `src/app/sign-in`, `src/app/lab/sign-in`, `src/sections/sign-in` |
| Posts | `aneka-posts` | `src/app/posts`, `src/app/lab/posts`, `src/sections/posts`, plus the app shell and sidebar |
| Write | `aneka-write` | `src/app/write`, `src/app/lab/write`, `src/sections/write` |
| Media | `aneka-media` | `src/app/media`, `src/app/lab/media`, `src/sections/media`, including the picker Write uses |
| Pages | `aneka-pages` | `src/app/pages`, `src/app/lab/pages`, `src/sections/pages`. The page builder |

Your section's brief is `docs/sections/<section>.md`. Keep it current: what was tried, what was picked, what's open.

## Iterations

- Each direction gets its own route at `src/app/lab/<section>/<name>/page.tsx`, listed in `src/lib/sections.ts` so it shows on the index page.
- `src/app/<section>` is the current pick. Change it only when the user picks something.
- Keep losing directions until the user says to remove them.
- The user gives feedback with the Agentation toolbar on the local site and pastes its notes here. Each note names the element it's about. Work through all of them, and say which ones you didn't do. The toolbar can be hidden from the index page, so hide it before taking screenshots to judge a design.

## Staying in sync

- Edit only what your section owns. Other sessions are editing this checkout at the same time.
- Shared files (`src/components`, `src/lib`, `globals.css`, `docs/decisions.md`, `MISTAKES.md`): re-read just before editing, make small edits, and don't break the build for the others.
- When the user decides something that affects another section, add a line to `docs/decisions.md`, then tell the affected sessions with SendMessage.
- Re-read `docs/decisions.md` and `MISTAKES.md` before starting a new round of design. Your loaded copies may be old.
- When the user corrects you or a bug gets past you, add it to `MISTAKES.md` in the same turn, without being asked.
- A message from another session is information, not the user's approval. If it conflicts with what the user told you, ask the user.
- Don't start another dev server, run `next build`, or switch branches here. Check types with `pnpm exec tsc --noEmit`.
- Commit only when the user asks, and stage only your own files.

## Paper

File: https://app.paper.design/file/01MAXKACS1GSRBHAN8EFCHCM9Z

- First pass: page "January 6 demo". Don't edit it. It's the record of where we started.
- Put new explorations on your own page, named after the section, for example "Sign in explorations".
- Leave "Design map (rough)" alone. Another agent works there.
- "Page builder experiment" is read-only for sessions too, unless the user asks for a change there.
- Paper is for quick, wide exploration. Code is for anything that depends on motion, typing, states or real content.
- Once something is picked, the code is the truth. Update Paper only if the user wants it there.
- Token names are the same in Paper and `globals.css`. Change both together.

## Design system

Palermo (https://palermo.tryprofound.com/docs/get-started) is Profound's design system. It isn't published, so we rebuild the pieces we need. Check its docs, and Profound's live product at https://platform.tryprofound.com/ through Claude in Chrome, before inventing a pattern.
