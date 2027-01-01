# Ideas

Suggestions from Claude, kept for later. **None of these are decided.** If one gets picked, move it to [decisions.md](decisions.md) or [TODO.md](../TODO.md).

## The ring

- **Random walk:** a button that hops a few steps along the ring and lands on someone's site.
- **Terms on the ring:** put winter, spring and fall graduates in that order within each year.
- **Terms in search:** intervals could take terms too, such as `[W2027, F2028)`.

## The look

- **Notation with a job:** only use a symbol if it does something.
- **A link preview image**, perhaps drawn from the ring.

## Joining and members

- **Checking site ownership without building anything:** someone applies, you reply with their three links, and they go live once the links are on their site.
- **Content rules:** decide early what kinds of sites get turned away, so the answer is the same for everyone.
- **Dead sites:** check members' sites on a schedule and flag the ones that are down. Not during a redirect, since that would slow every click.

## If sign-up gets built

- A Waterloo email proves someone controls the address, not their program, year or alumni status. Some alumni may not have one.
- Email links should expire, work once and be rate-limited.
- If the server opens submitted websites to check them, block private network addresses and limit redirects, size and time.
- Check a site again when a member changes its address.
- Keep private application details apart from public profiles.
- Next.js may be worth another look once there are logins and dashboards. The ring logic doesn't depend on a framework, so it could move.

## If analytics get added

- Clicks can be counted in the redirect handler. A failed count should never block the redirect.
- The numbers would show trips around the ring, not visits to members' sites.
- Settle a privacy notice, how long data is kept and bot filtering first. Avoid storing IP addresses.

## Quality

- Try the page with a screen reader and on an older phone.
- Run the tests automatically on pull requests and on every push to `main`. For now, the build catches a bad member file, but nothing else runs the tests before a change goes live.
- Show a short message and a link to the README when JavaScript is off or fails. For now, the page is blank.
- Add Prettier and ESLint, so the formatting stays consistent and common mistakes are caught.
