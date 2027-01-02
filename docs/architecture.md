# Architecture

**Status:** public, on a temporary address. This is a student project, not affiliated with the University of Waterloo.

How the project is organized and the mechanics of how each part works together.

For decisions that were made regarding the architecture and other aspects of the website, see [decisions.md](./decisions.md).

## The ring

Members are in a ring in the order they joined. Each one puts three links on their site (previous, webring, next), and those links never need changing when people join or leave. The homepage draws the ring by graduation year instead, as a picture to explore.

## How it works now

This describes the current build. Anything not listed under [Decided](./decisions.md#decided) is open to change.

- **Order:** `src/lib/loop.ts` decides both orders. Previous and next follow `src/data/members.json`, where new people are added at the end, so someone new only goes between the newest member and the first. The drawing goes by graduation year, then by when people joined. Graduate students use the year they expect to finish.
- **Drawing:** a circle for each person, coloured by graduation year, with their name outside it. Circles get smaller and overlap as people join, and the ring stays the same size.
- **Empty circles:** the ring always has at least 36 circles. Until there are that many people, `src/lib/slots.ts` spreads them out and the rest are drawn as faint, empty circles, which can't be picked. Beside them are faint invitations such as "your name here", listed in `src/components/drawRing.ts`.
- **Tie:** `src/components/drawTie.ts` draws a pink tie printed with LaTeX on its own canvas. Its size and place are set by `.tie` in `src/styles.css`, and the title and intro leave room for it.
- **Photo:** the MC building in 1968, at the bottom of the window under the ring. It only shows on windows at least 900 pixels wide that are tall enough to leave room there, and it fades out before it reaches the ring's names or the list. It's made from [68-12-15_003](https://digital.library.uwaterloo.ca/uwdl-ba79d563-23bd-47d6-a4b1-871eb00f989f/math-building-exterior) in the University of Waterloo Archives, which is in the public domain. It was cropped to leave out the people in it, then coloured, faded and given scratches. Its size and place are at the end of `src/styles.css`.
- **Goose:** decoration only. It honks when clicked, and when a search finds no one. It stands still for people who have asked their device for less motion.
- **Magnifier:** the ring magnifies the part under the mouse, more strongly the more people there are. The names beside the picked one taper off in a smooth curve, and the picked one is slightly larger than the curve. Long names that aren't picked are drawn a little smaller and narrower, so the curve looks smooth. Names over 25 letters are cut off around the ring. It looks the same with a mouse and by touch. It works on the circles and names, and fades out on either side. Moving slowly goes name by name, and moving quickly travels around the ring. Clicking holds someone, so the mouse can reach their link in the middle.
- **Touch:** on a touchscreen, a finger on the circles moves the magnifier around the ring with it, and the closest person is picked. After a flick, the magnifier keeps going for a moment, then settles on someone. Tapping someone moves it to them. Swiping up or down anywhere but the circles scrolls the page.
- **Name directions:** names on the left are turned around, so none are upside down. `src/lib/labels.ts` lets a name that moves past the top or bottom keep its direction until it's well clear, then fades it out and back in the other way around.
- **Middle:** shows whoever is picked, with a link to their site. Long names and addresses get smaller to fit. The link only shows the domain, cut off after 24 letters, and pointing at it or holding it with a finger shows the whole address. Tapping or clicking opens the site.
- **Hint:** when the ring comes into view, the magnifier moves around it a little and back, picking people on the way, unless someone has asked their device for less motion. A few words in the middle say how to use it, until someone does.
- **Redirects:** `/next/:id` and `/prev/:id` send a temporary, uncached redirect to a website in the member file.

  | Request from | Result |
  | --- | --- |
  | An active member | The next or previous active member |
  | Someone inactive | Whoever would be beside them |
  | The only active member | Their own site |
  | A placeholder that has left | Whoever would be beside it |
  | An unknown ID | A 404 page linking to the webring |

- **Joining:** the site links to [How to join](../README.md#how-to-join) in the README, which covers the issue form and the links to add. Approved requests are [handled by GitHub Actions](#add-change-or-remove-a-member).
- **Placeholders:** Placeholder X, Y and Z (`x`, `y` and `z`) are in `src/data/placeholders.ts`, not the member file, so the join automation never touches them. Their pages are `/x`, `/y` and `/z`. `inRing` in `src/lib/loop.ts` leaves them out once there are 5 active real members, and brings them back if the number drops below 5. Their pages and links keep working either way.
- **Widget:** a few lines of HTML in the README, with short inline styles: two arrows, and the logo as an image from our site. Members with a dark website use a different logo file.
- **Logo:** in `public/`. `logo-light.svg` and `logo-dark.svg` are in colour, for light and dark backgrounds, and `logo-black.svg` and `logo-white.svg` are the same in black and white. Members' websites load these, so they can't move, and changing one changes it everywhere. The browser tab icon, `favicon.svg`, is the same drawing and changes with the browser's own light or dark mode.
- **Members:** a JSON file, sent to every visitor's browser. Changes go live when they're pushed to `main`.
- **Graduation term:** stored for each member but not used yet. The ring, sorting and search only look at the year.
- **List:** each row links to that person's site. It's in the order people joined, and can be sorted by graduation year, which also groups it by year. Either order can be reversed. The circle beside each name has the same colour as on the ring. Very long names continue on another line. Long addresses are cut off, and pointing at the row shows the whole address. On phones, addresses go under the names and are shown in full.
- **Search:** name, program, year, website, or an interval of years such as `[2027, 2029)`. It also moves the ring to the first person found.
- **Look:** wine, pink and mustard on cream. There is no dark version, so it looks the same in dark mode.
- **Loading:** `src/assets.ts` holds the page back until the font has loaded, and the photo where it shows, or for 2 seconds at most.
- **Stack:** React, TypeScript and Vite, with a Cloudflare Worker for the redirects. The ring is drawn on a 2D canvas.

## Run it

You need Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the address it prints. The `/next` and `/prev` links work locally too.

| Command | What it does |
| --- | --- |
| `npm test` | Checks the ring, redirects, search, member file and member requests |
| `npm run build` | Type-checks and builds the site and server |
| `npm run preview` | Runs the built site, redirects included |

## Add, change or remove a member

There are two issue forms: one to join, and one to change details or leave. Both work the same way:

1. Check their request and website, then add the `approved` label. Only people with access to the repo can add labels.
2. `.github/workflows/requests.yml` opens a pull request that makes the change in `src/data/members.json`. If an answer is missing or invalid, it comments on the request and takes the label off instead.
3. Check the pull request and merge it. The workflow replies to them, with their widget if they're new, then closes the request.

Anyone with a GitHub account can send a request about any member. For changes and removals, the pull request says whether it came from the same account as that member's join request. If it didn't, or there's no join request to compare with, check that it's really them before merging. The join request is found through the title of the commit that added them, such as `Add ada.example (#12)`, so keep that title when merging.

To turn someone down after approving them, close the pull request. If a request is edited after approval, or its pull request has a conflict, take the label off and add it again. That redoes the pull request from the request's current answers and the current member file.

The workflow needs **Allow GitHub Actions to create and approve pull requests** turned on, under Settings > Actions > General.

To do any of this by hand, edit `src/data/members.json`, run `npm test`, then push to `main`. A mistake that would break the site, such as a missing name or a repeated ID, stops the build, so the live site stays as it was.

```json
{"id":"ada.example","name":"Ada Example","website":"https://ada.example","program":"Pure Math","graduationYear":2028,"graduationTerm":"spring","sample":false,"active":true}
```

- `id` is their full web address in lowercase, without `https://`, `www.` or a slash at the end, such as `uwaterloo.ca/~ada`. Their links are then `/next/uwaterloo.ca/~ada` and `/prev/uwaterloo.ca/~ada`. The links also work with `https://`, `www.`, capitals or a slash at the end, in case someone writes it that way. Members never see the word ID: the README, forms and replies call it the website they joined with. An address with unusual characters, or one that's already someone's ID, needs an ID chosen by hand.
- `id` is permanent, even if their website moves. Never change it or give it to someone else, because it's in the links on that person's site.
- `website` must use HTTPS.
- `graduationYear` and `graduationTerm` can be when they expect to finish. The term is `winter`, `spring` or `fall`.
- When someone leaves or their site is down, set `active` to `false`. **Don't delete them**, or the links still on their site will break. The form does this for people who leave. Their details stay in the file, which is public. To bring someone back, set `active` to `true` by hand.

The reply copies the widget from [Your Widget](../README.md#your-widget), the first HTML code block in the README. When the site moves to its real domain, update the addresses there.

## Deploy

Cloudflare Workers builds and publishes the site on every push to `main`. For now it's on a temporary `workers.dev` address. A plain static host won't work, because `/next` and `/prev` need the server.

Members' links use the `workers.dev` address. `workers_dev` in `wrangler.jsonc` keeps it on when a domain is added, so those links keep working. Renaming the Worker or changing the account's `workers.dev` name would break them.

`math.uwatering.com` is being set up as the permanent address. `uwatering.com` belongs to someone else, and a Worker can only use a domain in its own Cloudflare account, so the address goes through a small Cloudflare Pages project, also called `uw-math-webring`:

- Its only code is `pages/_worker.js`, which passes every request to the Worker through a service binding named `SITE`. It has no copy of the site, so a push to `main` updates both addresses.
- It isn't connected to GitHub. If `pages/_worker.js` ever changes, it has to be uploaded to the Pages project by hand.
- The domain is added under the project's **Custom domains**. The owner of `uwatering.com` points a CNAME record for `math` at `uw-math-webring.pages.dev`.
- Every request to this address counts towards the Workers free plan's 100,000 a day, images and scripts included. On the `workers.dev` address only `/next` and `/prev` do.

## Find your way around

| Where | What |
| --- | --- |
| `src/main.tsx` | Starts the page, and picks between the homepage and a placeholder's page |
| `src/site.ts` | Site name and the How to join address |
| `src/assets.ts` | Loads the font and the photo before the page shows |
| `src/App.tsx` | The homepage: what's selected, what's searched for, and the layout |
| `src/components/` | The pieces of the page, one per file |
| `src/components/Ring.tsx`, `ringView.ts`, `drawRing.ts` | The ring: its place on the page, its movement and clicks, and its drawing |
| `src/components/drawTie.ts` | The tie beside the title |
| `src/components/Goose.tsx` | The goose on the search box |
| `public/` | The logo and the browser tab icon |
| `src/mc-1968.webp` | The photo of MC |
| `src/styles.css` | All the styles, and the colours the ring uses |
| `src/lib/loop.ts` | Who is in the ring, and both orders |
| `src/lib/lens.ts` | The maths of the magnifier |
| `src/lib/labels.ts` | Which way each name around the ring is written |
| `src/lib/slots.ts` | Which circle on the ring is whose, and who is being pointed at |
| `src/lib/members.ts`, `src/lib/search.ts` | IDs and member checks, search |
| `src/data/members.json` | The members |
| `src/data/placeholders.ts`, `src/components/PlaceholderPage.tsx` | Placeholder members and their pages |
| `server/navigation.ts` | `/next` and `/prev` |
| `server/worker.ts`, `vite.config.ts` | Connect `/next` and `/prev` to Cloudflare, and to the local site |
| `wrangler.jsonc` | Cloudflare settings |
| `pages/_worker.js` | Passes `math.uwatering.com` to the Worker |
| `scripts/requests.ts`, `.github/workflows/requests.yml` | Adds, updates and removes members from approved requests |
| `.github/ISSUE_TEMPLATE/` | The forms for joining, and for changing details or leaving |
| `tests/` | One file for each part, with shared made-up members in `helpers.ts` |
| [docs/decisions.md](./decisions.md) | What's decided, what's still open |
| [docs/ideas.md](./ideas.md) | Suggestions, not decided |
| [TODO.md](../TODO.md) | What's left before launch |
| [AGENTS.md](../AGENTS.md) | Rules for AI coding tools |
