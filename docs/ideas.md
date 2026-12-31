# Ideas

Suggestions from Claude, kept for later. **None of these are decided.** If one gets picked, move it to [decisions.md](decisions.md) or [TODO.md](../TODO.md).

## The ring

- **Untangle:** the loop starts out looking knotted, and a button relaxes it into a plain circle. In topology that's an unknot. A trefoil can't do it without being cut.
- **Random walk:** a button that hops a few steps along the ring and lands on someone's site.
- **Terms on the loop:** split each year into three, so winter, spring and fall graduates sit at slightly different heights. Each person would cross the "today" line after their own term, instead of everyone in July.
- **Terms in search:** intervals could take terms too, such as `[W2027, F2028)`.

## The look

- **STIX for math, Jost for words:** the equation, +1 and −1, and ring positions in a serif, so a change of font means math. A mockup of this was made.
- **Weight for hierarchy:** bold for the title, medium for whatever is selected, regular for the rest, grey for details. The site does this now.
- **Notation with a job:** only use a symbol if it does something, like ∅ for no results.
- **One decorative thing:** keep the loop as the only decoration on the page.
- **A favicon and link preview image**, perhaps drawn from the loop.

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
- Run the tests automatically on pull requests.
- Add Prettier and ESLint, so the formatting stays consistent and common mistakes are caught.
