import { arrange } from '../src/lib/loop.ts';
import type { Member, Registry } from '../src/lib/members.ts';

/** Fixed, so the tests give the same result every day. 2026 is the latest class to have graduated. */
export const date = new Date('2026-12-29T12:00:00Z');

/** A made-up member. Marked as a sample, so change that to test how real members are treated. */
export const person = (id: string, graduationYear = 2027): Member => ({
  id,
  name: id,
  website: `https://${id}.example/`,
  program: 'Pure Math',
  graduationYear,
  graduationTerm: 'spring',
  sample: true,
  active: true,
});

/** Any number of people, p0, p1 and so on, with years spread from 2012 to 2031. */
export const crowd = (n: number): Registry => ({
  members: Array.from({ length: n }, (_, i) => person(`p${i}`, 2012 + ((i * 7) % 20))),
});

/** IDs of the active members, in ring order. */
export const order = (data: Registry) =>
  arrange(
    data.members.filter((m) => m.active),
    date,
  ).ring.map((m) => m.id);

/** A request to the webring's server. */
export const request = (path: string, method = 'GET') =>
  new Request(`https://ring.example${path}`, { method });
