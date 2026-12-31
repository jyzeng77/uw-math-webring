# Decisions

What has been decided, how the site works now, and what is still open. Tasks are in [TODO.md](../TODO.md). To see how the site currently works and how to set things up, check out [architecture.md](./architecture.md).

Only record a reason here if the owner gave it. Suggestions that haven't been decided go in [ideas.md](ideas.md).

## Goals

- Connect the personal sites of Waterloo math students and alumni in one continuous ring.
- Adding or removing a member never means changing anyone else's links.
- Minimalist, playful but still academic, and not AI-looking.
- Visually inspired by the [CS Webring](https://cs.uwatering.com/), but not a copy of it.
- A simple first version that can grow.

## Decided

December 2026.

- The loop is shaped by graduation year, as long as it stays clean.
- One font for now: Jost. Euler and Old Standard were tried and disliked.
- More complex widgets are left out of the first version.
- Join requests come through a GitHub issue form.
- The first design, a directory with three switchable styles, was replaced.

## How it works now

This describes the current build. Anything not listed under Decided is open to change.

- **Placement:** `src/lib/loop.ts` places members by graduation year, alumni above the line marked "today" and students below. Graduate students use the year they expect to finish.
- **Order:** ring order follows the loop. The page and the redirects use the same function. Someone's neighbours can change when people join or a class graduates, but their links stay the same.
- **Graduating:** a year's class moves above the line in July. This is a placeholder: see graduation terms below.
- **Redirects:** `/next/:id` and `/prev/:id` send a temporary, uncached redirect to a website in the member file.

  | Request from | Result |
  | --- | --- |
  | An active member | The next or previous active member |
  | Someone inactive | Whoever would be beside them |
  | The only active member | Their own site |
  | An unknown ID | A 404 page linking to the webring |

- **Embed:** three plain HTML links.
- **Members:** a JSON file, sent to every visitor's browser. Changes go live when they're pushed to `main`.
- **Search:** text, or an interval of years such as `[2027, 2029)`.
- **Look:** black on white, reversed in dark mode, with pink on the loop, underlines and hover.
- **Stack:** React, TypeScript and Vite, with a Cloudflare Worker for the redirects. The loop is drawn on a 2D canvas.

## Still open

- **Graduation terms.** Waterloo has three terms, and a student may graduate in any of them. The site only stores a year. Supporting terms would affect the member file, the join form, where people sit on the loop, search, and when someone counts as an alum.
- **Domain.** Everyone's links will point to it. The site is on a temporary `workers.dev` address for testing.
- **Checking that someone owns their site.**
- **Checking that someone is a Waterloo math student or alum.** Program and graduation year are self-reported.

## Possible later

- Self-service sign-up with a Waterloo email
- Member accounts and profile editing
- Website ownership checks
- Approval and moderation
- A database
- Analytics: clicks through the ring, by member and over time
- More directory search and filtering
- More complex widgets
