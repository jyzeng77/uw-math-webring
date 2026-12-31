import type { Member, Registry } from '../src/lib/members.ts';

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

/** A request to the webring's server. */
export const request = (path: string, method = 'GET') =>
  new Request(`https://ring.example${path}`, { method });
