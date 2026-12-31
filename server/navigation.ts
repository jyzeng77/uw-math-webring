import { arrange, inRing, mod } from '../src/lib/loop.ts';
import { registry, type Member, type Registry } from '../src/lib/members.ts';

/**
 * The /next/:id and /prev/:id links on members' sites. Used by the deployed
 * Worker (worker.ts) and by Vite locally (vite.config.ts).
 *
 * These addresses are on other people's websites, so they can't change.
 */

export type Direction = 'next' | 'prev';

/** Any address that belongs to the ring links, even if the ID is missing or malformed. */
const RING_LINK = /^\/(next|prev)(\/|$)/;
/** A complete link. Captures the direction and the ID. */
const COMPLETE_LINK = /^\/(next|prev)\/([a-z0-9][a-z0-9.-]*)\/?$/;

/** Neighbours change as people join and leave, so browsers must ask every time. */
const HEADERS = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };

const NOT_FOUND_PAGE = `<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <title>Not in the ring</title>
  <h1>This member is not in the ring.</h1>
  <p>The link may have a typo.</p>
  <a href="/">See who is in the ring</a>
</html>
`;

/**
 * Finds who comes after or before a member. Someone who has left (active: false,
 * or a placeholder that is no longer needed) is slotted back in only for this
 * lookup, so links still on their site lead to the people who would be beside them.
 *
 * Returns null if the ID is unknown or there is no one to go to.
 */
export function resolveNeighbor(
  { members }: Registry,
  id: string,
  direction: Direction,
  date = new Date(),
): Member | null {
  const source = members.find((member) => member.id === id);
  if (!source) return null;

  const current = inRing(members);
  const { ring } = arrange(current.includes(source) ? current : [...current, source], date);
  // Alone in the ring, their links lead back to their own site, unless they have left.
  if (ring.length === 1) return source.active ? source : null;

  const step = direction === 'next' ? 1 : -1;
  return ring[mod(ring.indexOf(source) + step, ring.length)];
}

/** Answers a request for a ring link. Returns null for any other address. */
export function handleNavigation(request: Request, data: Registry = registry): Response | null {
  const { pathname } = new URL(request.url);
  if (!RING_LINK.test(pathname)) return null;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { ...HEADERS, Allow: 'GET, HEAD' },
    });
  }

  const [, direction, id] = pathname.match(COMPLETE_LINK) ?? [];
  const neighbor = id ? resolveNeighbor(data, id, direction as Direction) : null;
  if (!neighbor) {
    return new Response(request.method === 'HEAD' ? null : NOT_FOUND_PAGE, {
      status: 404,
      headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  // Only ever redirect to an address from the member file, never one from the request.
  return new Response(null, { status: 302, headers: { ...HEADERS, Location: neighbor.website } });
}
