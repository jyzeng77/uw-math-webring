# Architecture

How the project is organized and the mechanics of how each part works together.

For decisions that were made regarding the architecture and other aspects of the website, see [decisions.md](./decisions.md).

## The Loop

Everyone sits on the loop by graduation year, alumni above the line and students below. Each member puts three links on their site (previous, webring, next), and those links never need changing when people join or leave.

**Status:** testing on a temporary address, not launched. Every member in the repo is made up. This is a student project, not affiliated with the University of Waterloo.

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

To get someone's links, select them on the site and use "Copy the HTML" under Join. Do this on the real domain, since the links use whatever address the page is on.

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
| [docs/decisions.md](docs/decisions.md) | What's decided, how it works, what's still open |
| [docs/ideas.md](docs/ideas.md) | Suggestions, not decided |
| [TODO.md](TODO.md) | What's left before launch |
| [AGENTS.md](AGENTS.md) | Rules for AI coding tools |
