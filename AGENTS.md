# Working on the Waterloo Math Webring

Read [docs/decisions.md](docs/decisions.md) before changing the design, the ring order or the stack. It lists what was already tried and turned down. If you think a decision is wrong, say so and ask. Don't quietly undo it.

The owner is fairly new to frontend frameworks. Explain tradeoffs in plain language.

## Commands

```sh
npm ci
npm run dev
npm test
npm run build   # also type-checks
```

Run the tests and the build before calling anything done. For visual changes, look at the page at phone and desktop widths, in light and dark mode.

## Never

- Change, reuse or delete a member `id`. To remove someone, set `active` to `false`.
- Change the `/next/:id` and `/prev/:id` addresses. They are on other people's websites.
- Cache the redirects, or redirect to an address taken from the request.
- Put private information in `src/data/members.json`. It is sent to every visitor.
- Add invented people without `"sample": true`.
- Deploy, merge to `main` or make the repo public without being asked.

## Code

- `src/lib/loop.ts` is the only place that decides ring order. The page and the server must both use it.
- Keep `src/lib` and `server` free of React and browser APIs.
- Keep it small. Ask before adding a dependency.
- Change behaviour, change a test. Cover rings of 0, 1, 2 and many.
- The list and links must work without the drawing.

## Design

- One font, Jost: 600 for the title, 500 for whatever is selected or active, 400 for the rest. Grey is for details.
- Black on white, reversed in dark mode. Pink (`#f03ca8`) only on the loop, underlines and hover.
- The loop is the one decorative thing on the page. If something else competes with it, cut it.
- Math notation has to do a job. No symbols as decoration.
- No cards, rounded boxes, shadows, gradients, icons, badges or all-caps labels.
- Only animate in response to the visitor, and respect reduced-motion settings.
- Write short, plain sentences. A joke is welcome if it is also true.

## Docs

- New or changed decision: add a dated entry to `docs/decisions.md`.
- Finished or new task: update `TODO.md`.
- Changed page: replace `docs/screenshot.png`.
