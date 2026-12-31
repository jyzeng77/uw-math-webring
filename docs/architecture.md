# Architecture

**Status:** testing on a temporary address, not launched. This is a student project, not affiliated with the University of Waterloo.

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
  | A placeholder that has left | Whoever would be beside it |
  | An unknown ID | A 404 page linking to the webring |

- **Joining:** the site links to [How to join](../README.md#how-to-join) in the README, which covers the issue form and the links to add. Approved requests are [added by GitHub Actions](#add-or-remove-a-member).
- **Placeholders:** Placeholder X, Y and Z (`x`, `y` and `z`) are in `src/data/placeholders.ts`, not the member file, so the join automation never touches them. Their pages are `/x`, `/y` and `/z`. `inRing` in `src/lib/loop.ts` leaves them out once there are 5 active real members, and brings them back if the number drops below 5. Their pages and links keep working either way.
- **Embed:** three plain HTML links.
- **Members:** a JSON file, sent to every visitor's browser. Changes go live when they're pushed to `main`.
- **Graduation term:** stored for each member but not used yet. Placement and search only look at the year.
- **List:** each name links to that person's site. The loop and the −1 and +1 buttons select someone without leaving the page.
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
| `npm test` | Checks the ring, redirects, search, member file and join requests |
| `npm run build` | Type-checks and builds the site and server |
| `npm run preview` | Runs the built site, redirects included |

## Add or remove a member

When someone fills in the join form:

1. Check their request and website, then add the `approved` label. Only people with access to the repo can add labels.
2. `.github/workflows/join.yml` opens a pull request that adds them to `src/data/members.json`. If an answer is missing or invalid, it comments on the request and takes the label off instead.
3. Check the pull request and merge it. The workflow replies with their ID and links, then closes the request.

To turn someone down after approving them, close the pull request. If a request is edited after approval, take the label off and add it again to use the new answers.

The workflow needs **Allow GitHub Actions to create and approve pull requests** turned on, under Settings > Actions > General.

To add someone by hand or change their details, edit `src/data/members.json`, run `npm test`, then push to `main`.

```json
{"id":"ada.example","name":"Ada Example","website":"https://ada.example","program":"Pure Math","graduationYear":2028,"graduationTerm":"spring","sample":false,"active":true}
```

- `id` is their domain without `www.`, for now. If someone else already has that domain, as on a shared host, the path is added: `uwaterloo.ca-ada`.
- `id` is permanent, even if they move to another domain. Never change it or give it to someone else, because it's in the links on that person's site.
- `website` must use HTTPS.
- `graduationYear` and `graduationTerm` can be when they expect to finish. The term is `winter`, `spring` or `fall`.
- When someone leaves or their site is down, set `active` to `false`. **Don't delete them**, or the links still on their site will break.

The reply copies its links from [How to join](../README.md#how-to-join). When the site moves to its real domain, update the addresses there.

## Deploy

Cloudflare Workers builds and publishes the site on every push to `main`. For now it's on a temporary `workers.dev` address. A plain static host won't work, because `/next` and `/prev` need the server.

## Find your way around

| Where | What |
| --- | --- |
| `src/main.tsx` | Starts the page, and picks between the homepage and a placeholder's page |
| `src/site.ts` | Site name, byline and the How to join address |
| `src/App.tsx` | The homepage: what's selected, what's searched for, and the layout |
| `src/components/` | The pieces of the page, one per file |
| `src/components/Ring.tsx`, `ringView.ts`, `drawRing.ts` | The loop: its place on the page, its movement and clicks, and its drawing |
| `src/styles.css` | All the styles, and the colours the loop uses |
| `src/lib/loop.ts` | Loop shape and ring order |
| `src/lib/members.ts`, `src/lib/search.ts` | Member checks, search |
| `src/data/members.json` | The members |
| `src/data/placeholders.ts`, `src/components/PlaceholderPage.tsx` | Placeholder members and their pages |
| `server/navigation.ts` | `/next` and `/prev` |
| `server/worker.ts`, `vite.config.ts` | Connect `/next` and `/prev` to Cloudflare, and to the local site |
| `scripts/join.ts`, `.github/workflows/join.yml` | Turns approved join requests into members |
| `tests/` | One file for each part, with shared made-up members in `helpers.ts` |
| [docs/decisions.md](./decisions.md) | What's decided, what's still open |
| [docs/ideas.md](./ideas.md) | Suggestions, not decided |
| [TODO.md](../TODO.md) | What's left before launch |
| [AGENTS.md](../AGENTS.md) | Rules for AI coding tools |
