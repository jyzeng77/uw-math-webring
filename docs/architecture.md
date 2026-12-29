# Architecture and decisions

## Stack

React + TypeScript + Vite, with one small Cloudflare Worker for the redirects. Next.js would earn its place once login, profile editing or an approval queue are needed; the ring logic has no framework in it and could move over.

The loop is drawn on a 2D canvas with a short projection function. It is one line and some points, so a 3D library was not worth its download size.

## Data and navigation

Stable IDs are separate from ring order. Order is computed from graduation years by `arrange`, using member IDs to break ties, so it does not depend on the order of the file. The browser and the server run the same function. A page left open across a membership change or the July rollover can briefly disagree with the redirects; reloading fixes it.

Redirects are 302 with `Cache-Control: no-store`, since a cached redirect could outlive a membership change. They only ever go to websites in the registry. The registry ships to the browser, so never put private emails or verification tokens in it.

Moving to a database means loading members from it in two places: the page and the redirect handler. The rest stays the same.

## Design

- One font (Jost) in three weights: 600 for the title, 500 for whatever is selected or active, 400 for the rest. Grey is for detail.
- Pink is the Math faculty's tie. It appears only on the loop, underlines and hover.
- Notation has to do a job: positions count from 0 mod n, intervals search years, the empty set means no results.
- The ring faces whoever is selected. Reduced-motion settings skip the animation. The list works without the drawing.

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

## Known limits

- Made-up members only.
- Changing members means editing JSON and redeploying.
- No sign-up, login, ownership checks, moderation, site health checks or analytics.
- Graduation years are self-reported.
- The Cloudflare setup has not been deployed or tested on an account.
