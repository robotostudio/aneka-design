# Decisions

Decisions by the user that apply across sections. Newest at the bottom of each list. Add the date and section.

## Product

- Aneka is a separate product for now, not a tab inside Profound. (28 Dec)
- Follow Profound's design system and product patterns. (28 Dec)
- Demo scope comes from the January 6 milestone in Linear. Publishing, scheduling, review, history and preview have no demo ticket. (28 Dec)
- Leave tech lead questions out of reports. (28 Dec)
- The demo opens on a full workspace, not an empty one. (29 Dec, Posts)

## Look

- The sample workspace is Roboto Studio, with its R mark, robotostudio.com addresses and logo in Media. Use it wherever sample content needs a company, and keep it subtle. Name and domain come from `src/lib/workspace.ts`. (29 Dec)
- Dark is the default. (28 Dec)

## Sign in

- One step at a time: email first, then password. (28 Dec)
- Sign-in screens and emails keep Profound's logo and name for now, instead of Aneka. (29 Dec)
- Sign-in follows Profound's live site: email with the button beside it, then a second screen with the greyed email, the password and a full-width button. This replaces Stack. (29 Dec)
- The panel is one post, start to finish: written, given a picture, then folded into the posts list. Signing in opens the card out into the app. It replaces the three cards. (29 Dec)
- The workspace menu, with Log out, and the session ended dialog are on every page. Add `?session=ended` to any address to show the dialog. (30 Dec)
- The panel's story carries into the app: the post it publishes is the first one in the list. (30 Dec)

## Posts

- The list is version A: Profound's library rows, with tabs and filters on two rows, and a grid view. It's live at `/posts`. (29 Dec)
- Live posts have to stand out. Published has a green icon, and nothing else on a row is green. (29 Dec)
- Posts has Profound's Ask AI Marketer bar, with one or two hardcoded scenarios. It keeps their name for it. (29 Dec)
- The Ask bar is the version with suggestions: Cosmos's shimmer and suggestion panel, and Profound's blue light while it works and when it's done. It's live at `/posts`. (29 Dec)
- The Ask bar can publish a post, and always asks first: "publish @title", then a Publish button. (29 Dec)
- The AI Marketer bar from Posts is the default on every page that has one, Write included. Use `Composer` in `src/sections/posts/ask/composer.tsx`, and don't rebuild it from Profound's. (30 Dec)
- "No posts yet" is a typewriter you can use: type a title, pull the page out and it becomes the post. It keeps Profound's 13px heading, and it's live at `/posts`. (30 Dec)
- The typewriter's page outline gets a little brighter when you reach it with Tab. Mouse users never see it. (30 Dec)
- Sample posts keep their age on every visit, so a demo never opens on a week-old list. Anything really edited shows its real time. (30 Dec)

## Write

- Logging out with unsaved words asks first. (30 Dec)
- The editor with the content gap chip is live at `/write`. `/write?post=<id>` opens a post, and `/write` starts a new one. (30 Dec)
- Write starts as a close match to Profound's own editor, Documents, then adds what a post needs. (29 Dec)
- Publishing is in the demo, as a light version: publish, live, and publish changes. Scheduling, review, history and preview stay out. (29 Dec)
- The demo shows one Profound insight inside a post, once the basics feel good. (29 Dec)
- The post's URL should be visible and hard to get wrong, without solving problems nobody has. (30 Dec)
- The AI Marketer bar is live at `/write`, and takes you through its changes one at a time. Nothing changes until you keep it. (30 Dec)
- After publishing, the first click outside the "This post is live" panel goes through, so leaving takes one click. Every other pop-up in Write only closes. (30 Dec)
- That insight is a "Content gap" chip beside the section, with the explanation in a pop-up. It animates once, when it comes into view. (30 Dec)
- Look at Write again when `docs/research/profound-taste.md` is in. (29 Dec)

## Media

- `/media` is the library with the AI Marketer bar: Upload sits beside the bar, and one suggestion at a time says what you'd gain and does it. This replaces the "Needs alt text" tab. (30 Dec)
- Messages about a file name it, as in Posts, and tooltips are Write's, with the keys in them. (30 Dec)
- Media's header stays as it is when scrolling. (30 Dec)
- Inserting a file accepts the suggested alt text that's showing. (30 Dec)
- Files dropped straight into a post also join the library. (30 Dec)
- Start with the library, based on Profound's Artifacts. The picker inside a post reuses it. (29 Dec)
- The demo includes suggested alt text, faked, even though PRO-7 leaves it out. (29 Dec)
- Deleting a file doesn't ask first. It offers Undo instead, unlike PRO-7. (29 Dec)

## Pages

- Blocks have to be visual. You always see the real block at full size, never only a list of fields or a tiny thumbnail. That's the problem to solve, and what page builders such as Sanity get wrong. (30 Dec)
- Editing should feel as close as possible to the published page, and instant. (30 Dec)
- Start with direction A, on the page itself. The rail-and-fields builder (round 1 in Paper) is out. (30 Dec)
- The page still needs a traditional field box at the side, as in the Paper experiments. It goes alongside editing on the page, and doesn't replace it. (30 Dec)
- AI Marketer writes a new page block by block, in view. What it can't know, such as a date, a price or a customer's words, is left as a marked [blank], never made up. (30 Dec, our proposal, built after the user said to start on new pages)
- The field panel also shows the whole page as a nested structure, for people who work that way. Enterprise is the top priority. (30 Dec)
- The builder stays still unless you move it. The user found the first version jumpy and easy to get lost in. (30 Dec)
- Pages has no January 6 ticket, but the user is aiming to have it in the demo. (30 Dec)

## Sidebar

- Trash is one screen for posts and media, with Restore. Posts builds it, Media supplies its deleted files. (30 Dec)
- Posts comes first, above Pages. (28 Dec)
- Trash is in the sidebar. (28 Dec)
- The environment switch in the footer is fine for now, to be iterated on later. (28 Dec)
- The top stays calm: no divider under New post, and room around it. Lines between groups show only when collapsed, as on Profound. (29 Dec)

## Shared

- One tooltip everywhere. `AppShell` shows it: add `data-tip`, and `data-keys` for the shortcut, to any control. A dialog needs its own `<Tooltips />`, because it covers the shell's. (30 Dec, Pages)

## How we work

- Fixing review findings must not change how anything works, looks or feels. If a fix would, leave it and ask the user. (30 Dec)
- This is a frontend prototype. Focus on how it works and feels in the browser, fake the rest, and ignore backend specs. (29 Dec)
- The Paper screens are a first pass by an agent. Each section gets proper research, ideas and iterations with the user. (29 Dec)
- Code and Paper together, back and forth, with one session per section. (29 Dec)
- Keep the index page light: the current pick and main starting points show, other screens and iterations are folded away. (29 Dec)
