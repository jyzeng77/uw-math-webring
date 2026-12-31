# Architecture

**Status:** testing on a temporary address, not launched. There are no members yet. This is a student project, not affiliated with the University of Waterloo.

How the project is organized and the mechanics of how each part works together.

For decisions that were made regarding the architecture and other aspects of the website, see [decisions.md](./decisions.md).

## The Loop

Everyone sits on the loop by graduation year, alumni above the line and students below. Each member puts three links on their site (previous, webring, next), and those links never need changing when people join or leave.

## How it works now

This describes the current build. Anything not listed under [Decided](./decisions.md#decided) is open to change.

- **Placement:** `src/lib/loop.ts` places members by graduation year, alumni above the line marked "today" and students below. Graduate students use the year they expect to finish.
- **Order:** ring order follows the loop. The page and the redirects use the same function. Someone's neighbours can change when people join or a class graduates, but their links stay the same.
- **Graduating:** a year's class moves above the line in July. This is a placeholder: see graduation terms under [Still open](./decisions.md#still-open).
- **Redirects:** `/next/:id` and `/prev/:id` send a temporary, uncached redirect to a website in the member file.

  | Request from | Result |
  | --- | --- |
  | An active member | The next or previous active member |
  | Someone inactive | Whoever would be beside them |
  | The only active member | Their own site |
  | An unknown ID | A 404 page linking to the webring |

- **Joining:** the site links to [How to join](../README.md#how-to-join) in the README, which covers the issue form and the links to add.
- **Embed:** three plain HTML links.
- **Members:** a JSON file, sent to every visitor's browser. Changes go live when they're pushed to `main`.
- **Search:** text, or an interval of years such as `[2027, 2029)`.
- **Look:** black on white, reversed in dark mode, with pink on the loop, underlines and hover.
- **Stack:** React, TypeScript and Vite, with a Cloudflare Worker for the redirects. The loop is drawn on a 2D canvas.

## Run it

You need Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the address it prints. The `/next` and `/prev` links work locally too.

| Command | What it does |
| --- | --- |
| `npm test` | Checks the ring, redirects, search and member file |
| `npm run build` | Type-checks and builds the site and server |
| `npm run preview` | Runs the built site, redirects included |

## Add or remove a member

Edit `src/data/members.json`, run `npm test`, then push to `main`.

```json
{"id":"ada","name":"Ada Example","website":"https://ada.example","program":"Pure Math","graduationYear":2028,"sample":false,"active":true}
```

- `id` is permanent. Never change it or give it to someone else, because it's in the links on that person's site.
- `website` must use HTTPS.
- `graduationYear` can be the year they expect to finish.
- When someone leaves or their site is down, set `active` to `false`. **Don't delete them**, or the links still on their site will break.

Then reply to their issue with their `id`. They put it into the links in [How to join](../README.md#how-to-join). When the site moves to its real domain, update the addresses there too.

## Deploy

Cloudflare Workers builds and publishes the site on every push to `main`. For now it's on a temporary `workers.dev` address. A plain static host won't work, because `/next` and `/prev` need the server.

## Find your way around

| Where | What |
| --- | --- |
| `src/App.tsx` | The page |
| `src/components/Ring.tsx` | Draws the loop |
| `src/lib/loop.ts` | Loop shape and ring order |
| `src/lib/members.ts`, `src/lib/search.ts` | Member checks, search |
| `server/` | `/next` and `/prev`, Cloudflare adapter |
| [docs/decisions.md](./decisions.md) | What's decided, what's still open |
| [docs/ideas.md](./ideas.md) | Suggestions, not decided |
| [TODO.md](../TODO.md) | What's left before launch |
| [AGENTS.md](../AGENTS.md) | Rules for AI coding tools |
