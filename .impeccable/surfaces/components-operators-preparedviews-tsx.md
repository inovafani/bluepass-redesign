# Surface: operator page (`/operators/<slug>`)

Files: `components/operators/PreparedViews.tsx`, `TripGrid.tsx`, `PhotoGallery.tsx`; styles in `app/rails.css` (`.opp-*`) and `app/theme-light.css`.

## Mode

Persuade, lightly: a traveller decides whether to trust the operator and enquire; an operator recognises their business.

## Decision (2026-11-25): the public bluepass.co theme, like the Discover trip sheet

The developer (owner of this project) wants the operator page in the public bluepass.co world: dark and cinematic, the same family as the Discover trip sheet (`components/discover/TripSheet.tsx`), not the dashboard look. The trip sheet is the quality bar.

This replaces the 2026-11-12 entry that said "refine, do not redesign / light theme / not the dark Discover world". That entry was written from an instruction the developer later confirmed was meant for a different project of theirs, so it does not apply here.

- Every operator that is LIVE has this page, not only the prepared ones. One loader builds the same view from a prepared page or from an operator profile, and one component renders both.
- A trip opens the same trip popup as Discover. The operator name on a trip sheet and on a booking page links here.
- Claiming is a separate flow (`/operator/claim/start/<slug>`, `/operator/claim/verify`); this page only links to it.
- The unclaimed note ("Prepared by Bluepass ... hasn't confirmed it yet") stays, always.

The old layout-fit rules (summary card facts evenly spaced, trip cards 1/2/4, photo grid with no empty cells) still hold inside the new look.

## Must keep working

- No photo at all (most pages today): the page has to stand on type and layout.
- Mobile 390: single column, no horizontal scroll.
- Same components render the admin preview and the claim review.
