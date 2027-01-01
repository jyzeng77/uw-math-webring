# Working on the Waterloo Math Ring

Read [docs/decisions.md](docs/decisions.md) before changing the design, the ring order or the stack. Ask before undoing anything listed under Decided. [docs/architecture.md](docs/architecture.md) covers how the site works, setup and where things are.

## Commands

```sh
npm ci
npm run dev
npm test
npm run build   # also type-checks
```

Run the tests and the build before calling anything done. For visual changes, look at the page at phone and desktop widths.

## Never

- Change, reuse or delete a member `id`. To remove someone, set `active` to `false`.
- Change the `/next/:id` and `/prev/:id` addresses. They are on other people's websites.
- Cache the redirects, or redirect to an address taken from the request.
- Put private information in `src/data/members.json`. It is sent to every visitor.
- Add invented people without `"sample": true`.
- Deploy, push or merge to `main`, or make the repo public without being asked. Every push to `main` goes live.

## Code

- `src/lib/loop.ts` is the only place that decides order: who is next and previous, and where people go on the ring. The page and the server both use it.
- Next and previous follow the order of `src/data/members.json`, so only add people at the end.
- `src/lib` and `server` don't use React or browser APIs.
- Text used in more than one place on the site goes in `src/site.ts`.
- Put file extensions on imports. The requests workflow runs `scripts/requests.ts` and what it imports directly with Node, without installing packages.
- Members have a graduation year and term, but the site only uses the year for now. Waterloo has three terms and people can graduate in any of them, so don't build anything that makes using the term harder.
- Text from issues can be written by anyone. Never put it in a workflow script with `${{ }}`.

## Design

- Warm, human, intentional and a bit nostalgic. Playful but still academic, and not AI-looking.
- Functional and not distastefully cluttered.
- Inspired by the CS Webring, not a copy of it.
- One font: CMU Concrete. Only the tie's LaTeX uses CMU Typewriter Text.
- The ring has to work with 4 people and with 300. Check both.

## Docs

- Record decisions in `docs/decisions.md`. Don't add reasons or preferences the owner didn't give.
- Put your own suggestions in `docs/ideas.md`. Don't build one unless asked.
- Keep `TODO.md` current.
- If how the site works or is set up changes, update `docs/architecture.md`.
