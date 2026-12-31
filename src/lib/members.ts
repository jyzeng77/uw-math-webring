import data from '../data/members.json' with { type: 'json' };
import { placeholders } from '../data/placeholders.ts';

// The join workflow runs this file and its imports directly with Node, without
// installing anything. Keep the file extensions on imports, and don't add packages.

/** Winter is January to April, spring is May to August, fall is September to December. */
export const terms = ['winter', 'spring', 'fall'] as const;
export type Term = (typeof terms)[number];

export interface Member {
  /** Their domain when they joined. Permanent: never change or reuse it, because the links on their site use it. */
  id: string;
  name: string;
  website: string;
  program: string;
  /** Actual or expected. Decides where the member sits on the ring, but not who their neighbours are. */
  graduationYear: number;
  /** Stored but not used yet. The ring and search only look at the year. */
  graduationTerm: Term;
  /** Placeholder profile, not a real person. */
  sample: boolean;
  /** false = left the ring. Keep the record so their old links still work. */
  active: boolean;
}

/** Short text for a link to their site: the address without the parts everyone's has. Placeholders say what they are. */
export function siteName({ website, program }: Member) {
  // Placeholders' pages are on this site, so their address is only a path.
  if (website.startsWith('/')) return program;
  return website.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
}

/** The contents of src/data/members.json. */
export interface Registry {
  members: Member[];
}

/** Returns the registry unchanged, or throws an error naming the first member with a problem. */
export function validateRegistry(registry: Registry): Registry {
  const ids = new Set<string>();
  for (const member of registry.members) {
    const { id, website, graduationYear, graduationTerm } = member;

    if (!/^[a-z0-9][a-z0-9.-]*$/.test(id) || ids.has(id)) {
      throw new Error(`Member IDs must be unique lowercase domains or slugs: ${id}`);
    }
    ids.add(id);

    const url = new URL(website);
    if (url.protocol !== 'https:' || url.username || url.password) {
      throw new Error(`Member websites must use HTTPS without credentials: ${id}`);
    }
    if (!Number.isInteger(graduationYear) || graduationYear < 1950 || graduationYear > 2100) {
      throw new Error(`Graduation year must be a whole number from 1950 to 2100: ${id}`);
    }
    if (!terms.includes(graduationTerm)) {
      throw new Error(`Graduation term must be winter, spring or fall: ${id}`);
    }
  }
  return registry;
}

/** Everyone in the member file, plus the placeholders. */
export const registry: Registry = {
  members: [...validateRegistry(data as Registry).members, ...placeholders],
};
