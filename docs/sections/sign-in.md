# Sign in

**Tickets:** PRO-1 (login). The auth itself is faked here.
**Covers:** sign in, forgotten password, first time from an invite, sign out, session ended
**First pass in Paper:** "January 6 demo", screens 1.1 to 1.5

## Known

- Email first, then password. The right-hand panel is locked. See `docs/decisions.md`.
- The first pass also splits the invite into name, then password, to match.
- Sign out sits in the workspace menu at the top left.
- Session ended is a dialog with the password box in it, so people don't lose their page.
- Company sign-in (SSO) is later.

## Open

- The panel was designed as a carousel of three cards with drifting dots. Paper only shows a still, so the motion has never been tried.
- The wait after too many wrong passwords is a placeholder (20 seconds).

## Tried and picked

Nothing yet.
