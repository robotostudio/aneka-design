# Media

**Tickets:** PRO-7 (basic media library). Use its feature list for what people can do. Skip the storage, server and database parts.
**Covers:** library, upload, file details, delete, and the picker inside a post
**First pass in Paper:** "January 6 demo", screens 3.3 and 4.1

## Known, from the ticket

- Upload many files at once, with progress, errors and retry for each file.
- Grid of thumbnails, newest first, filtered by images or videos. Search by title, file name, alt text and caption.
- Edit title, alt text and caption, and copy the link.
- Deleting hides the file, and posts that use it still show it. The ticket says to ask first. The user chose Undo instead.
- Too big or wrong type shows a clear error. Sample rules to fake: 100 MB a file, 10 minutes a video, MP4 only, no SVG.
- Everything works with only a keyboard.
- Out of scope: tags, where a file is used, version history, cropping. The ticket also leaves out AI alt text, but the user put it in the demo.

## Open

- Trash is one screen for posts and media, built by Posts. Media supplies `useTrashedMedia()` and `restore(ids)`. There's no "delete forever", because posts keep showing deleted files.
- Files dropped into a post should join the library. Media's side is `addDropped(files)`, tried on `/lab/media/picker`. Write connects it after PR #6.
- Selecting several files at once. PRO-7 has it for later, but Artifacts has checkboxes and the picker now has a range preview to reuse.

## Tried and picked

**Picked: the library with the AI bar** (30 Dec), live at `/media`. The same screen with "Try states" is at `/lab/media/ask`. The version before it is kept at `/lab/media/library`.

**Library** (`/lab/media/library`, 29 Dec). Profound's Artifacts, with what a CMS needs on top.

- From Artifacts, measured live: the header, type tabs, filter chips, grid and list switch, 72px rows. A grid card is 273px wide with a 16:9 preview, a 76px footer, 12px corners and 16px gaps. The taste research hadn't seen the grid view.
- Uploads happen on the tile. The picture sharpens as it uploads. Problems stay on their own tile. A dropped connection keeps its half-sharp picture and carries on from the same point.
- Suggested alt text is never used until someone accepts it. "Needs alt text" lists what's left, and Enter accepts one and opens the next.
- A file opens in a dialog, 1080 by 680 at most, so the library behind doesn't move.
- Search shows where it matched when the title doesn't.
- Suggestions only exist for the sample files. A file from your own computer has none, because nothing really looks at it.
- Sample photos and the video are saved in `public/samples` (30 Dec), so Media works without internet. Posts, Pages and the sign-in panel still load theirs from Lorem Picsum.

**Checked against the taste research** (29 Dec, same route). What changed and why:

- One row of tabs instead of tabs plus pills. "All" was selected twice, and Kevin objects to two active states at once. This departs from Artifacts.
- **30 Dec, from the user: the top right felt cramped and busy.** Six controls were stacked in two tight rows. Now it's Search, View and Upload. View holds the layout, the order and who uploaded it, and "Uploaded by" shows beside the tabs only while it's narrowing the list. The "…" on a grid tile shows only when you point at the tile or reach it with the keyboard.
- List view spacing now matches Artifacts, from Posts' measurements: 16px from thumbnail to title, 28px row buttons, 8px between filters, the line under the tabs 84px from the panel's top, and who uploaded it in the meta line.
- The open picture grows from its tile in 250ms, on the curve of Profound's quick look. Stepping between files doesn't animate.
- The title is renamed in place at the top of the panel. Alt text actions sit inside the field, so accepting one moves nothing.
- From Palermo: the scrim (black at 80%, 4px blur, 70% grey), the header (70% with 8px blur), the sliding tab line, and 13px rounded checkboxes.
- Kept without the orange type icon Artifacts puts on images. Every file here is a picture or a video, and videos show their length.

Still short of it: selecting several files in the library, and the light theme.

**Picker** (`/lab/media/picker`, 29 Dec). For choosing files inside a post.

- The size and layout are Profound's "Add from Knowledge Bases", measured live: 920 by 600, a 64px header, a prompt with a 258px search beside it, and a footer. Our buttons sit on the right, because alt text takes the left.
- Tiles are the library's, smaller. Numbers show the order files go into the post. Holding Shift previews the range before you click.
- The last file chosen shows its alt text at the bottom. Editing it there changes only this post. Inserting accepts what's on show. Suggestions you haven't seen go along as `suggestion`, so the post can ask.
- A file uploaded here is chosen as soon as it lands, and it's in the library too.
- Keyboard: search has focus, down goes to the files, space chooses, Enter inserts.

How Write uses it: render `<MediaPicker kind="image" | "video" | "all" onPick onClose />` from `src/sections/media/media-picker.tsx`. Each item has id, kind, src, width, height, alt, decorative, caption, name, and sometimes duration and suggestion. Save the `id` and read the file with `useMediaItem(id)`, because `src` for a file from this computer stops working after a refresh.

**Library with the AI bar** (`/lab/media/ask`, 30 Dec). The user asked for a floating panel, chose these two jobs, and asked for Upload beside it, because it's the button used most here. Picked.

- The bar is the shared `Composer` from Posts, so its look, light and suggestions are the ones the user picked there. What it can do lives in `src/sections/media/ask`.
- **Describe pictures.** The tiles say "Writing alt text" while it works. Then each picture has its suggested words in a field, and files named by a camera get a real name. Nothing is saved until "Use all", and Undo puts it all back.
- **Find a cover for a post.** Three pictures, each with a reason, never the one it already has. "Use as cover" changes the post in Posts. A live post keeps its old cover for readers until its edits are published.
- Anything else gets a plain answer about what it can do, and points to Search for finding a file.
- **30 Dec, from the user: focus on the outcome, with smart suggestions that act.** The "Needs alt text" tab is gone here. In its place, one suggestion at a time sits above the pictures, saying what you'd gain ("Help 4 pictures show up in search") with a button that runs it in the bar. Posts without a cover come next. Finishing or skipping one brings up the next, and the row closes when none are left. Skips last until the browser tab closes. Tiles say "Describe" and do it.
- What we claim has to be true: described pictures can be found in our search, and Google says it uses alt text to understand images. There's no evidence that it earns AI citations, so we don't say so.
- Upload is 48px, as tall as the bar, and moves with it. It leaves the header, so there's only one. Send stays grey until you type, so there's one bright button at rest.
- **30 Dec, from the user: the bar and button blended into the photos.** A 176px shade at the bottom fades and blurs what passes behind them, like the header does at the top, and an open panel has a soft dark halo. The last row scrolls clear of it.
- Faked: the pairings and reasons are written by hand in `plan.ts`. A file from your own computer gets an empty field to fill in, and is never offered as a cover.
- Left out: finding files by description, making pictures, and actions on several files.
- **Small details** (30 Dec, all approved by the user): every press of Delete counts while tiles fade, and holding the key down doesn't. The picker brings back what was chosen, and the alt text typed, if it's reopened for the same post within two minutes. Cancel clears it. Messages name the file. Times read as in Posts. Tooltips come from the shell. The file view and the picker render their own as well, because a dialog covers the shell's.
- **30 Dec, from the user: "Move to Trash" in the file view read as the main action,** because it sat at the bottom right. It's a small trash icon at the top now, a little apart from Close. The user didn't want it behind a "…" menu. The view saves by itself, so it has no main button. The bottom holds the file's facts and Copy link.
- Sample files keep their age (30 Dec), so the demo doesn't open on old dates. Files uploaded in the last hour stay above them, as in Posts.
