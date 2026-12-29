# Posts

**Tickets:** PRO-9 (Profound look and feel)
**Covers:** app shell, sidebar, empty workspace, posts list
**First pass in Paper:** "January 6 demo", screens 2.1 and 2.2. A large project with grouped types is on "Profound UI (Palermo)".

## Known

- Statuses are Draft and Published only. No review statuses in the demo.
- This section owns the app shell and sidebar, which Write and Media also use. Tell them before changing its size or structure.
- The sidebar lists Pages, Authors, Categories, Review, Schema and Trash, which have no demo screens. In code they show but can't be clicked.

## Open

- How the sidebar scales from 3 content types to 50. The first pass uses folders where opening one closes the last.
- Whether both New post buttons (sidebar and list header) are needed.

## Tried and picked

Nothing yet. `src/components/sidebar.tsx` is a plain copy of the first pass, there so the other sections have a frame.
