import type { Member } from './members.ts';

/**
 * Who is in the ring, and in what order. There are two orders:
 *
 * - The route, which the /next and /prev links follow, is the order people joined.
 * - The picture of the ring on the page goes by graduation year.
 *
 * The list on the page can use either.
 */

export const TAU = 2 * Math.PI;

/** Remainder that is never negative, unlike `%`. */
export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** With this many real members, the placeholders leave. */
const ENOUGH_REAL_MEMBERS = 5;

/**
 * Who is in the ring now: active members, plus placeholders until there are
 * enough real people. They are in the order they joined, because new members
 * are always added to the end of the member file.
 */
export function inRing(members: Member[]) {
  const active = members.filter((member) => member.active);
  const real = active.filter((member) => !member.sample);
  return real.length >= ENOUGH_REAL_MEMBERS ? real : active;
}

/** Sorts by graduation year, earliest first. People who share a year stay in the order they came in. */
export function byYear(members: Member[]) {
  return [...members].sort((a, b) => a.graduationYear - b.graduationYear);
}

/** Numbers the graduation years in the ring from 0, earliest first. The page gives each its own colour. */
export function numberYears(members: Member[]) {
  const years = new Set(byYear(members).map((member) => member.graduationYear));
  return new Map([...years].map((year, i) => [year, i]));
}

/**
 * Finds who joined just after (1) or before (-1) a member, wrapping around at the ends.
 * Someone who has left (active: false, or a placeholder that is no longer needed) is
 * slotted back in only for this lookup, so links still on their site lead to the people
 * who would be beside them.
 *
 * Returns null if the ID is unknown or there is no one to go to.
 */
export function neighbor(members: Member[], id: string, step: 1 | -1): Member | null {
  const source = members.find((member) => member.id === id);
  if (!source) return null;

  const current = new Set(inRing(members)).add(source);
  const route = members.filter((member) => current.has(member));
  // Alone in the ring, their links lead back to their own site, unless they have left.
  if (route.length === 1) return source.active ? source : null;
  return route[mod(route.indexOf(source) + step, route.length)];
}
