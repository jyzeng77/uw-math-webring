import { neighbor } from '../src/lib/loop.ts';
import { registry, toId, type Registry } from '../src/lib/members.ts';

/**
 * The /next/:id and /prev/:id links on members' sites. Used by the deployed
 * Worker (worker.ts) and by Vite locally (vite.config.ts).
 *
 * These addresses are on other people's websites, so they can't change.
 */

/** Any address that belongs to the ring links, even if the ID is missing or unknown. */
const RING_LINK = /^\/(next|prev)(\/|$)/;
/** A complete link. Captures the direction and the ID, which can have slashes in it. */
const COMPLETE_LINK = /^\/(next|prev)\/(.+)$/;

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
  const destination = id ? neighbor(data.members, toId(id), direction === 'next' ? 1 : -1) : null;
  if (!destination) {
    return new Response(request.method === 'HEAD' ? null : NOT_FOUND_PAGE, {
      status: 404,
      headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  // Only ever redirect to an address from the member file, never one from the request.
  return new Response(null, {
    status: 302,
    headers: { ...HEADERS, Location: destination.website },
  });
}
