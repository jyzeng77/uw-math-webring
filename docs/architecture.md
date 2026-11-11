# Architecture and decisions

## Repository review

Verified repository: `jyzeng77/uw-math-webring`, private, owned by the authenticated user with admin/push access. The repository was empty when inspected. The earlier `MokshaP007/ignition-hacks` result was unrelated and has not been modified.

## Stack choice

React + TypeScript + Vite, React Three Fiber + Three.js, and one small serverless Worker. Vite handles local development and static bundling. The server component is required for real HTTP redirects: this is not a wholly static deployment.

Next.js would bring an integrated server router, server rendering, and full-stack conventions. Those are useful when authentication, profile editing, application review, or SEO-rendered profiles are immediate requirements. They do not currently justify introducing its client/server component model and routing conventions solely for a directory and WebGL scene. Future authentication can use a backend beside this frontend; adopting Next.js later is also possible, but not necessary to move data to a database.

React is used because this prototype has coordinated state across filters, profile selection, embeds, and a React Three Fiber scene. A static directory alone would not require React. No UI framework, global state library, or authentication dependency is included.

References consulted:
- https://vite.dev/guide/
- https://r3f.docs.pmnd.rs/getting-started/introduction
- https://nextjs.org/docs/app

## Data and navigation

The registry separates stable member IDs, profiles, active state, and deterministic navigation order. Startup/build validation catches duplicate IDs, inconsistent ordering, and non-HTTPS or credential-bearing URLs. Only public profile fields belong here; do not commit private emails or ownership tokens to a frontend-bundled registry.

The HTTP handler accepts GET/HEAD and responds with 302 + `Cache-Control: no-store`. Permanent redirects would risk cached stale destinations after membership changes. Invalid/inactive/deleted source IDs receive a 404 and directory link. Selection and 3D loading play no role in navigation.

The JSON registry is bundled into each central deployment. Membership changes therefore require rebuilding/redeploying the app. The endpoint contract survives database adoption: load active members and ordered IDs from storage before invoking the pure neighbor resolver. Both frontend and handler should then read the same authoritative API/storage rather than maintaining separate copies.

## Visualization

The reference plane is y=0; alumni are placed above, undergraduates below, and graduate students near it. The placement is deterministic from structured status and IDs. A closed centripetal Catmull-Rom spline passes through all eight sample nodes. The visual order is independent of navigation order and should never be presented as an exact next/previous path. With fewer than three members the spline is omitted; nodes still render.

The current prototype exposes member names via the adjacent selector and profile panel. A selected node gets a larger radius and highlight ring. Drag rotates and scroll/pinch zooms. The scene renders on demand, limits pixel ratio, lazy-loads its large bundle, and has no continuous auto-animation. The conventional directory remains available and keyboard accessible. An error boundary covers WebGL/render failures; the scene is opt-in on all devices.

## Registration and verification roadmap

No form currently accepts or stores applications. A future registration flow should use private backend records for email, verification token hashes and expiration, ownership challenges, approval state, and moderation history. Public member records should remain a separate projection containing only publishable fields.

Suggested sequence:
1. Add PostgreSQL/Supabase and server-side membership reads; preserve stable IDs and endpoint paths.
2. Add email login/verification with rate limits, one-use expiring tokens, and explicit supported university email domains. Email control does not prove program, year, or alumni status.
3. Verify website ownership via a random token in a known file or the embed. Keep verification tokens separate from public IDs. If server-fetching URLs, implement SSRF protection: block private/reserved IPs, revalidate DNS and redirects, cap body size/time, and restrict protocols.
4. Add pending/approved/suspended states, admin approval and audit history, then member profile edits. Changes to a website may require ownership re-verification.
5. Expose only approved public fields through the directory API. Treat classification as self-reported until independently verified. Do not assume institutional SSO access.

## Analytics roadmap

No analytics is collected. A future event can record source member, destination, direction, and coarse time at the redirect handler. Keep writes bounded and best-effort so analytics failure cannot prevent redirecting. Define consent/privacy notice, minimal retention, aggregation, bot filtering, and cost limits before rollout. Avoid raw IPs or full referrers by default. Counts measure webring navigation only, not total visits to external websites.

## Layout revision

The homepage now uses a compact, searchable member table inspired by the CS Webring (https://cs.uwatering.com/) and the simple search-first SE Webring (https://se-webring.xyz/). Decorative cards, display fonts, slogans, avatars, and color panels were removed. The embed and existing 3D prototype sit in collapsed disclosures.

## Known limits

- Fictional samples only; no verified members or university affiliation.
- Maintainer-managed JSON, with rebuild required for updates.
- No sign-in, registration, ownership verification, moderation UI, automated health checks, or analytics.
- External sites may fail; no request-time availability check is attempted.
- 3D is an exploratory prototype. Labels and richer layouts can be revised independently of navigation.
- Large 3D bundle is isolated from the directory through lazy loading.
- Cloudflare configuration is prepared but not publicly deployed or account-verified.
