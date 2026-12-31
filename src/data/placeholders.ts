import type { Member } from '../lib/members.ts';

export interface Placeholder extends Member {
  /** Heading of their page. */
  opening: string;
}

const placeholder = (id: string, graduationYear: number, opening: string): Placeholder => ({
  // The page is on this site, so the address has no domain to update when the site moves.
  id, name: `Placeholder ${id.toUpperCase()}`, website: `/${id}`, program: 'This could be you', graduationYear, graduationTerm: 'spring', sample: true, active: true, opening,
});

/**
 * Not real people. Kept out of members.json, which the join script edits.
 * inRing in src/lib/loop.ts decides when they leave. Don't delete them after that,
 * or the links on their pages will break.
 */
export const placeholders = [
  placeholder('x', 2018, 'Let x be a math student.'),
  placeholder('y', 2020, 'Suppose y is a math student.'),
  placeholder('z', 2028, 'There exists z, a math student.'),
];
