import { registry, type Registry } from '../src/lib/members.ts';
import { arrange, inRing } from '../src/lib/loop.ts';

/**
 * Finds who comes after or before a member. Someone who has left (active: false,
 * or a placeholder that is no longer needed) is slotted back in only for this
 * lookup, so links still on their site lead to the people who would be beside them.
 */
export function resolveNeighbor(data: Registry, id: string, direction: 'next' | 'prev', date = new Date()) {
  const source = data.members.find(member => member.id === id);
  if (!source) return null;
  const current = inRing(data.members);
  const { ring } = arrange(current.includes(source) ? current : [...current, source], date);
  if (ring.length === 1) return source.active ? source : null;
  return ring[(ring.indexOf(source) + (direction === 'next' ? 1 : -1) + ring.length) % ring.length];
}
/** Shared by Vite locally and the deployment Worker. No client-side redirect dependency. */
export function handleNavigation(request: Request, data: Registry = registry): Response | null {
  const path = new URL(request.url).pathname;
  if (!/^\/(next|prev)(\/|$)/.test(path)) return null;
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', {status:405, headers:{...headers, Allow:'GET, HEAD'}});
  const match = path.match(/^\/(next|prev)\/([a-z0-9][a-z0-9.-]*)\/?$/);
  const member = match ? resolveNeighbor(data, match[2], match[1] as 'next'|'prev') : null;
  if (!member) return new Response(request.method === 'HEAD' ? null : '<!doctype html><html lang="en"><meta charset="utf-8"><title>Not in the ring</title><h1>This member is not in the ring.</h1><p>The link may have a typo.</p><a href="/">See who is in the ring</a></html>', {status:404, headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  // A future analytics write belongs here; it must not delay or break navigation.
  return new Response(null, {status:302, headers:{...headers, Location:member.website}});
}
