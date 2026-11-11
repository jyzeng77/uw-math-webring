# Waterloo Math Webring

A rough working MVP connecting the personal websites of Waterloo’s math community. Independent student project, not a university service. **All included profiles are fictional; their sites point to example.com.** No registration, authentication, tracking, or public deployment has been enabled.

## Run locally

Use Node.js 22.12+ (Node 24 recommended) and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL Vite prints. This server includes real `/next/:id` and `/prev/:id` HTTP redirect endpoints, alongside the React frontend.

```sh
npm test
npm run build
npm run preview
```

Preview also includes the redirect middleware. `dist/client` alone is not the complete application: a plain static host will not serve real redirect endpoints.

## What works

- Minimal homepage with a searchable member table, status filter, and ordinary website links.
- Lazy-loaded React Three Fiber scene: closed spline, selectable nodes, orbit/zoom controls, reset view, and keyboard-accessible member selector.
- The 3D prototype is collapsed and unloaded by default on all devices. Opening its disclosure loads the scene; closing it unmounts the scene. The directory stays available even if WebGL fails.
- Plain HTML embed generator with stable member IDs and copy button.
- Temporary, uncached server redirects resolving the current registry on each request.
- Tests for additions, removals, inactive members, wraparound, zero/one member, invalid IDs, methods, and registry integrity.

## Add, update, or remove a member

Edit `src/data/members.json`. Every member needs a unique permanent lowercase ID, an HTTPS website, name, program, status (`undergraduate`, `graduate`, `alumni`), optional graduation year, bio, tags, `sample`, and `active`. IDs must not be recycled. IDs must not change when names or URLs change.

`order` defines navigation explicitly. It must contain each active ID exactly once. The scene independently sorts profiles for positioning. Adding a member means adding their profile and ID to `order`. To pause a dead site or remove a member from navigation, set `active: false`; a later full deletion also removes their ID from `order`.

Run tests/build and redeploy the central app for a JSON update to become live. **Members never change existing embeds.** These JSON edits are a maintainer workflow, not automated self-service membership.

Deleted, inactive, and invalid source IDs return a 404 page with a directory link. An empty ring has no valid source; a one-member ring redirects back to that member. Dead external websites cannot be detected reliably during a redirect: mark them inactive after review. No request-time URL fetching or automatic health checker is included.

## Embed

Generate HTML in the app’s embed section. Before publishing embeds, use a permanent domain you control. Example for a real stable member ID:

```html
<nav aria-label="Waterloo Math Webring">
  <a href="https://YOUR-PERMANENT-DOMAIN/prev/MEMBER-ID">← Previous</a>
  <a href="https://YOUR-PERMANENT-DOMAIN/">Waterloo Math Webring</a>
  <a href="https://YOUR-PERMANENT-DOMAIN/next/MEMBER-ID">Next →</a>
</nav>
```

No JavaScript is needed on members’ sites. Their own CSS may style the links. Keep the central domain and these endpoint paths stable.

## Deployment preparation (not deployed)

The included `wrangler.jsonc` targets Cloudflare Workers with static assets, so the UI and redirects share a domain. `server/worker.ts` handles navigation first, then delegates other requests to the assets binding. The build emits a bundled Worker at `dist/server/index.js` and the website at `dist/client`.

If you decide to deploy, configure your Cloudflare account and permanent domain, then use the Wrangler CLI after building:

```sh
npm run build
npx wrangler deploy
```

This command publishes the site; it has **not** been run. Review Cloudflare’s current account and routing setup first. Do not deploy only the static files. Other serverless hosts can reuse `handleNavigation` with a host-specific adapter and route configuration.

## Project map

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Homepage, search, filters, scene selection |
| `src/components/RingScene.tsx` | 3D geometry and camera controls |
| `src/components/EmbedBuilder.tsx` | Plain HTML embed generator |
| `src/data/members.json` | Initial membership registry and order |
| `src/lib/members.ts` | Shared model, validation, status labels |
| `server/navigation.ts` | Pure neighbor resolution and HTTP handler |
| `server/worker.ts` | Cloudflare deployment adapter |
| `vite.config.ts` | Local and preview redirect middleware |
| `tests/navigation.test.ts` | Membership and redirect regression tests |
| `docs/architecture.md` | Stack decision, limits, extension plan |

The page includes three academic design studies, selectable in the comparison toolbar or with `?design=faculty`, `?design=seminar`, and `?design=index`. All share one registry, search/filter state, embeds, and navigation endpoints. See `docs/design-directions.md` for the branding references and rationale.

Barlow Condensed is bundled locally through @fontsource; Georgia, Verdana, and monospace fallbacks use device fonts. No external font-service, image, or texture downloads are required.
