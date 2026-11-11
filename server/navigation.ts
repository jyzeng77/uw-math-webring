import { registry, type Registry } from '../src/lib/members.ts';
export function resolveNeighbor(data: Registry, id: string, direction: 'next' | 'prev') {
  const ring = data.order.map(key => data.members.find(member => member.id === key)).filter(member => member?.active);
  const index = ring.findIndex(member => member?.id === id);
  if (index < 0 || ring.length === 0) return null;
  return ring[(index + (direction === 'next' ? 1 : -1) + ring.length) % ring.length]!;
}
/** Shared by Vite locally and the deployment Worker. No client-side redirect dependency. */
export function handleNavigation(request: Request, data: Registry = registry): Response | null {
  const path = new URL(request.url).pathname;
  if (!/^\/(next|prev)(\/|$)/.test(path)) return null;
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', {status:405, headers:{...headers, Allow:'GET, HEAD'}});
  const match = path.match(/^\/(next|prev)\/([a-z0-9][a-z0-9-]*)\/?$/);
  const member = match ? resolveNeighbor(data, match[2], match[1] as 'next'|'prev') : null;
  if (!member) return new Response(request.method === 'HEAD' ? null : '<!doctype html><html lang="en"><meta charset="utf-8"><title>Member unavailable</title><h1>This member is not in the ring.</h1><p>The ID may be invalid or the member may have left.</p><a href="/">Explore the member directory</a></html>', {status:404, headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  // A future analytics write belongs here; it must not delay or break navigation.
  return new Response(null, {status:302, headers:{...headers, Location:member.website}});
}
