# Decisions

How the webring works, why it is this way, and what might come next. Tasks are in [TODO.md](../TODO.md).

When a decision changes, add a new dated entry and mark the old one as replaced. Don't rewrite history: knowing what was already tried is half the point.

## Goals

- Connect the personal sites of Waterloo math students and alumni in one continuous ring.
- Members install their links once and never touch them again.
- Look playful and academic, as minimal as possible, and not like a template. The [CS Webring](https://cs.uwatering.com/) is an inspiration, not something to copy.
- Stay simple now without blocking self-service sign-up later.

## How it works

`src/lib/loop.ts` turns the member list into a loop. The oldest and newest members are its peaks and dips. Everyone else goes on a stretch between them at the height of their own year, wherever there is most room. That keeps the line smooth while every point sits at the right height. Larger rings get more waves: one peak below 8 members, two below 40, then three.

The page and the server run the same function, so +1 on the site and "next" on a member's site lead to the same person. A page left open while membership changes can briefly disagree with the server until it is reloaded.

`/next/:id` and `/prev/:id` answer with a temporary, uncached redirect:

| Request from | Result |
| --- | --- |
| An active member | The next or previous active member |
| Someone who left (`active: false`) | Whoever would be beside them |
| The only active member | Their own site |
| An unknown ID | A 404 page linking to the webring |

Redirects only go to websites in the member file, never to an address in the request.

## Decided

All from December 2026.

### The ring

**The loop is shaped by graduation year.** Alumni are above the line, students below, so the shape comes from who is in it and people rise past the line as they graduate.
- Turned down: a trefoil knot. It was a nod to the Math faculty's pink tie, but a fixed shape says nothing about the members.
- Turned down: marking alumni with open dots. Height already shows it.

**Ring order comes from the loop, not from when people joined.** Stepping by one should follow the line.
- Cost: someone's neighbours can change when people join or a class graduates. Their links still work.

**The line is labelled "today", and a class crosses it in July.** The July cut-off is a guess at when most people have graduated. It is one line in `loop.ts`.

**Graduate students are placed by the year they expect to finish**, like everyone else. There is no separate category.

**People who leave are marked inactive, not deleted.** Links may stay on their site for years and should still lead into the ring.

**Links are plain HTML.** They work on any site and need no script. Richer widgets were left out of the first version. If they come later, the plain links must keep working.

### The look

**One idea per page: the pink loop.** Everything else is black on white, or white on black in dark mode. Pink appears only on the loop, underlines and hover.

**Jost only, with hierarchy from weight.** Bold for the title, medium for whatever is selected or active, regular for the rest, grey for details.
- Turned down: Euler. It looks like a mathematician's handwriting, but it wasn't liked, and the version tried has no accented letters.
- Turned down: Old Standard, alone or paired with Jost. Too old-fashioned.
- Turned down: STIX and Franklin on their own.
- Set aside: Jost for words with STIX for math only. It worked, but one font was simpler. See ideas below.

**Math notation has to do a job.** Positions count from 0 mod n, `[2027, 2029)` searches years, ∅ means no results, Join is a definition, and ∎ ends the page.
- Turned down: graph paper, chalkboards, floating equations, decorative Greek letters and π jokes.

**No cards, bios, tags, filters or colour-coding.** They clutter the page, and the loop and search already do their work.
- Replaced: an earlier version with three switchable directory designs and the 3D view hidden in a collapsed section. It looked like a staff directory.

### The build

**React, TypeScript and Vite, with a small Cloudflare Worker.** The Worker exists because real redirects need a server.
- Turned down for now: Next.js. It earns its place once there are logins or dashboards. The ring logic has no framework in it and could move over.

**The loop is drawn on a 2D canvas.** It is one line and some points, and a short function handles the perspective.
- Turned down: Three.js with React Three Fiber. It was about 890 KB of code (236 KB compressed) for the same picture.

**Members live in a JSON file.** Simple and easy to review, but every change needs a redeploy. Moving to a database means changing where the page and the redirects load members from.
- The file is sent to every visitor's browser. Never put private emails or verification tokens in it.

### Joining

**Requests come through a GitHub issue form** until there are enough of them to justify building sign-up. It costs nothing, and people don't have to edit code.

## Still open

- **Domain.** Every member's links will point to it, so it has to be settled before anyone installs them.
- **Proving a site is yours.** Suggested: someone applies, a maintainer replies with their three links, and they go live once the links are on their site.
- **Proving a Waterloo connection.** Program and graduation year are self-reported for now.
- **What gets turned away.** There are no content rules yet.

## Ideas for later

**Playful**
- An unknot: the loop starts out looking tangled, and "untangle" relaxes it into a plain circle. A trefoil can't do that without being cut.
- A random walk: hop a few steps along the ring and land on someone's site.
- STIX for the math, Jost for the words.
- Richer embeds, as optional extras.

**Self-service sign-up**, roughly in this order:
1. Move members to a database such as PostgreSQL or Supabase, keeping IDs and link addresses the same.
2. Verify a Waterloo email with expiring, single-use links and rate limits. This proves someone controls the address, not their program, year or alumni status. Alumni may no longer have one.
3. Verify the website with a token or the webring links on the page. If the server fetches submitted sites, block private network addresses, re-check redirects, and limit size and time.
4. Add approval, suspension and profile editing. A changed website should be checked again.

Keep private application data apart from public profiles. Don't assume access to university sign-in.

**Analytics**
- Clicks could be counted in the redirect handler: who they came from, where they went and roughly when. A failed write must never block a redirect.
- This counts trips around the ring, not visits to members' sites.
- Before turning it on, settle a privacy notice, how long data is kept, bot filtering and cost. Avoid storing IP addresses.

**Upkeep**
- A scheduled check for dead sites. Never check during a redirect, because it would slow every click.
