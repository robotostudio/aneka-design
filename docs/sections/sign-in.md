# Sign in

**Tickets:** PRO-1 (login). The auth itself is faked here.
**Covers:** sign in, forgotten password, first time from an invite, sign out, session ended
**First pass in Paper:** "January 6 demo", screens 1.1 to 1.5

## Known

- Email first, then password. See `docs/decisions.md`.
- The first pass also splits the invite into name, then password, to match.
- Sign out sits in the workspace menu at the top left.
- Session ended is a dialog with the password box in it, so people don't lose their page.
- Company sign-in (SSO) is later.

## Open

- 1Password's menu can cover part of the Sign in button. Profound's has the same overlap and Enter still works, so it's left as is.
- The first pass also had "You don't have access yet", for someone signed in without a role. Not built.
- Sign-in uses Profound's logo for now. It's one file, `logo.tsx`, so it's easy to swap when Aneka has its own.
- The wait after too many wrong passwords is a placeholder (20 seconds).

## Research (29 Dec)

Signed-out pages viewed at 1440 x 900. No forms were submitted. Profound's password step comes from the user's screenshot.

- Profound's form: field plus a fixed 90px button column, 8px gap, so a longer button label can't resize the field.
- Profound's password step: same address, heading becomes "Welcome back!". The email stays as a greyed-out field, the password opens below it with "Forgot password?" on the label row, the button drops to full width underneath, and Back sits far below at the bottom left.
- Profound's move between steps (user's recording): Continue goes grey and its label becomes a spinner, for about 1.5s. Then the whole left side, email included, slides left about 25px, blurs and fades in about 0.2s. The password step fades in from the right, blurred to sharp, in about 0.3s. The panel carries on untouched and the password field is focused.
- 1Password's menu opens under the password field before the field has faded in, and covers the full-width Sign in button. Test ours with it.
- Profound's panel: a quote card moves on every 4.5s. The slide is fast at first and settles over about 1s. The centre card is 500 x 300, side cards are smaller and dimmed. The dots are a canvas.
- Profound's type: headings 24/32, weight 600, -0.25px tracking. Subtitles 14/24. Everything else 13/18, labels and buttons at weight 450. Inter with optical sizing on.
- Notion keeps a hidden password field in the same form as the email. web.dev recommends the same: one form, swap the visible field, so password managers can fill both.
- Labels above fields, a show-password button, an obvious forgot link, and don't ask for the password twice (web.dev).

## Tried and picked

**Picked: Like Profound** (29 Dec), the two screens on their live site. It's `/sign-in`. All versions share one faked flow and one moving panel.

- Theirs: layout, spacing, wording, the greyed email, Back, the bottom bar, and the whole form changing between steps.
- Ours: the panel, and "Ask an admin for an invite" where they have "Want a demo?" and "Talk to sales". Picking a language only changes the label.

Not picked, kept in the lab:

- **Stack** (`/lab/sign-in/stack`): the email stays and the password opens beneath it.
- **Swap in place** (`/lab/sign-in/swap`): the password takes the email's spot, button beside it.

To demo: any email works, and any password of 8 characters or more. A shorter one, such as `wrong`, shows the error, and three in a row locks it for 20 seconds. Nothing typed is stored or sent.

**Picked: New password** (29 Dec), at `/sign-in/new-password`, with `/sign-in/reset-email` and `/sign-in/link-expired`. Start at `/sign-in`, then Forgot password, Open email, and the link. It looks like sign-in's password step. One line under the field is the hint, the tick and the error. The button confirms the save, then goes to Posts. An expired link offers a new one.

**Picked: Invite** (29 Dec), at `/sign-in/invite-email`, `/sign-in/invite` and `/sign-in/invite-expired`. The same two screens as sign-in: name with Continue beside it, then the greyed email, a password and Back. The name needs no checking, so there's no wait. The button ends on "Welcome, Maya", then goes to Posts. An expired invite asks the person who sent it for a new one. The Stack-style version is in the lab at `/lab/sign-in/invite-stack`.

**Picked: Log out and session ended** (30 Dec), on every page through `AppShell`. Try the cases at `/lab/sign-in/session`. The dashed bar there sets up each case.

- The menu matches Profound's, from the user's screenshot: the email, the workspace, Settings, Theme and Log out. Left out: My Agency, Integrations, Getting started and the trust center. Settings and Theme have no screens, so they can't be clicked. It says "Log out", as theirs does.
- Logging out is in the workspace menu. With nothing unsaved it goes straight to `/sign-in`. If there are words that can't save, it asks first, in Palermo's confirm dialog. Write keeps those words in the browser, so it says that instead of warning they'll be lost.
- Session ended asks for the password over the page. It can't be dismissed, only signed in or out. Signing in puts the cursor back where it was.
- `session.ts` holds the faked state. Write sets `unsaved`. Add `?session=ended` to any page to show the dialog.
- Profound itself sends signed-out visitors to its sign-in page and returns them after.

**Picked: Panel, one post, start to finish** (29 Dec), on every main sign-in screen. Direction 8.3 from the taste research, with the ending of 8.2. The earlier three cards are at `/lab/sign-in/cards`.

- One card, one post. It's written, gets a picture, and folds into the first row of the posts list. The page keeps its size until the fold, the top edge never moves, and the picture becomes the row's thumbnail.
- `story-script.ts` is the whole timeline, about 13 seconds. The user found 18 too slow. Change words and timing there.
- No step marks under the card. They read as a carousel control and didn't blend with the dots, so the user had them removed. Hovering the card holds the story. Typing a password lets it finish its beat and stop. Reduced motion shows the finished list.
- The dots follow Profound's measured grid: even, dim, no glow.
- Signing in opens the card out into the app with a browser view transition (`open-app.ts`). Without support it just goes there.
- The rows match the real list (`src/sections/posts/row.tsx`): spacing, titles, photos and status marks. If that row changes, change the panel too. Photos come from Lorem Picsum, so the page needs the internet.

**Small details** (30 Dec). The user said yes to all of these:

- A click outside the workspace or language menu only closes it. `src/lib/press-away.ts` does this, and other menus can use it. Palermo's menus let the click through, so this is on purpose.
- "Caps Lock is on" shows under every password field, beside any hint or error. Browsers only report it with a key or a press, so it can't show before the first one.
- Text people read uses curly apostrophes, and the panel says "just now" as the list does.
