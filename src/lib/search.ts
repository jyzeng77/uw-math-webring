import { siteName, type Member } from './members.ts';

/** An interval of years, such as [2027, 2029). Captures the opening bracket, both years and the closing bracket. */
const INTERVAL = /^([[(])\s*(\d{4})\s*,\s*(\d{4})\s*([\])])$/;

/**
 * Turns what someone typed into a test for each member. It can be plain text, or
 * an interval of graduation years where, as in math, square brackets include the
 * year and round ones don't. An empty search matches everyone.
 */
export function matcher(query: string): (member: Member) => boolean {
  const text = query.trim().toLowerCase();

  const interval = text.match(INTERVAL);
  if (interval) {
    const [, open, from, to, close] = interval;
    // Years are whole numbers, so leaving one out is the same as moving by one.
    const first = open === '[' ? Number(from) : Number(from) + 1;
    const last = close === ']' ? Number(to) : Number(to) - 1;
    return ({ graduationYear }) => graduationYear >= first && graduationYear <= last;
  }

  return (member) =>
    [member.name, member.program, member.graduationYear, siteName(member)]
      .join(' ')
      .toLowerCase()
      .includes(text);
}
