# Waterloo Math Webring

A webring for University of Waterloo math students and alumni. A student project, not a university service. **Every included profile is made up and points to example.com.** There is no sign-up, login, tracking or public deployment yet.

## Run locally

Use Node.js 22.12+ (Node 24 recommended).

```sh
npm ci
npm run dev
```

Open the address Vite prints. The dev server also runs the real `/next/:id` and `/prev/:id` redirects.

```sh
npm test
npm run build
npm run preview
```

`dist/client` alone is not the whole app: a plain static host will not serve the redirects.

## How it works

- **The loop is the ring.** `src/lib/loop.ts` places everyone by graduation year: alumni above the line marked today, students below. The site and the redirects both use it, so +1 on the page and "next" on a member's site lead to the same person.
- **Order is computed, not stored.** It depends on graduation years, so someone's neighbours can change when people join or a class graduates (counted from July). Their links never change.
- **Search** takes text, or an interval of years such as `[2027, 2029)`.

## Add or remove a member

Edit `src/data/members.json`:

| Field | Notes |
| --- | --- |
| `id` | Permanent lowercase slug. Never change or reuse it. |
| `name`, `program` | Shown on the site. |
| `website` | HTTPS only. |
| `graduationYear` | Actual or expected. Graduate students use the year they expect to finish. |
| `sample` | `true` for made-up profiles. |
| `active` | Set to `false` when someone leaves or their site is down. |

When someone leaves, **set `active` to `false` instead of deleting them**. Everyone else skips them, and links still on their site lead to the people who would be beside them. Unknown IDs get a 404 page. Then run the tests, build and redeploy.

## Links for members' sites

Pick a person on the site and use "Copy the HTML" under Join. The links use whatever domain the page is on, so settle on a permanent domain before handing them out.

```html
<nav aria-label="Waterloo Math Webring">
  <a href="https://YOUR-DOMAIN/prev/MEMBER-ID">previous</a>,
  <a href="https://YOUR-DOMAIN/">math webring</a>,
  <a href="https://YOUR-DOMAIN/next/MEMBER-ID">next</a>
</nav>
```

## Deploying (not done yet)

`wrangler.jsonc` targets Cloudflare Workers, which serve the site and redirects from one domain. After setting up an account and domain:

```sh
npm run build
npx wrangler deploy
```

This publishes the site.

## Project map

| Path | What it does |
| --- | --- |
| `src/App.tsx` | The page |
| `src/components/Ring.tsx` | Draws the loop on a canvas |
| `src/lib/loop.ts` | Loop shape and ring order |
| `src/lib/members.ts` | Member type and checks |
| `src/lib/search.ts` | Text and interval search |
| `src/data/members.json` | The members |
| `server/navigation.ts` | `/next` and `/prev` |
| `server/worker.ts` | Cloudflare adapter |
| `vite.config.ts` | Redirects for local development |
| `docs/architecture.md` | Decisions and what could come later |
