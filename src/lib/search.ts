import type { Member } from './members.ts';

/** Plain text, or an interval of graduation years: [2027, 2029], (2027, 2029] and so on. */
export function matcher(query: string): (member: Member) => boolean {
  const q = query.trim();
  const interval = q.match(/^([[(])\s*(\d{4})\s*,\s*(\d{4})\s*([\])])$/);
  if (interval) {
    const [, open, from, to, close] = interval;
    return ({ graduationYear: y }) => (open === '[' ? y >= +from : y > +from) && (close === ']' ? y <= +to : y < +to);
  }
  return m => `${m.name} ${m.program} ${m.graduationYear}`.toLowerCase().includes(q.toLowerCase());
}
