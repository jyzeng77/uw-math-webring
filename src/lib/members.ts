import data from '../data/members.json' with { type: 'json' };
import { placeholders } from '../data/placeholders.ts';

// The requests workflow runs this file and its imports directly with Node, without
// installing anything. Keep the file extensions on imports, and don't add packages.

/** Winter is January to April, spring is May to August, fall is September to December. */
export const terms = ['winter', 'spring', 'fall'] as const;
export type Term = (typeof terms)[number];

export interface Member {
  /** Their web address when they joined, such as uwaterloo.ca/~ada. Permanent: never change or reuse it, because the links on their site use it. */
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

/** Starts with a domain or slug, then any path. Nothing that would need escaping in a link. */
const ID = /^[a-z0-9][a-z0-9.-]*(\/[a-z0-9._~%@+-]+)*$/;

/** How some sites write these characters in links. */
const CODES: Record<string, string> = { '%7e': '~', '%40': '@', '%3a': ':', '%2f': '/' };

/**
 * The id for a web address, however someone writes it in their links. Ignores capitals, "https://",
 * "www." and a slash at the end.
 */
export function toId(address: string) {
  return address
    .toLowerCase()
    .replace(/%(7e|40|3a|2f)/g, (code) => CODES[code])
    .replace(/^https?:\/+/, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

/** Whether something can be an id, and so be part of a ring link. */
export function isId(id: string) {
  return ID.test(id) && id === toId(id);
}

/** The contents of src/data/members.json. */
export interface Registry {
  members: Member[];
}

const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';

function isSafeWebsite(website: string) {
  try {
    const { protocol, username, password } = new URL(website);
    return protocol === 'https:' && !username && !password;
  } catch {
    return false;
  }
}

/**
 * Returns the registry unchanged, or throws an error naming the first member with a problem.
 * The member file can be edited by hand, so this doesn't trust its types. vite.config.ts loads
 * it too, so a bad member file stops the build instead of breaking the live site.
 */
export function validateRegistry(registry: Registry): Registry {
  const ids = new Set<string>();
  for (const member of registry.members) {
    const { id, name, website, program, graduationYear, graduationTerm } = member;

    if (!isId(id) || ids.has(id)) {
      throw new Error(`Member IDs must be unique lowercase web addresses or slugs: ${id}`);
    }
    ids.add(id);

    if (!isText(name) || !isText(program)) {
      throw new Error(`Members need a name and a program: ${id}`);
    }
    if (!isSafeWebsite(website)) {
      throw new Error(`Member websites must be full HTTPS addresses without credentials: ${id}`);
    }
    if (!Number.isInteger(graduationYear) || graduationYear < 1950 || graduationYear > 2100) {
      throw new Error(`Graduation year must be a whole number from 1950 to 2100: ${id}`);
    }
    if (!terms.includes(graduationTerm)) {
      throw new Error(`Graduation term must be winter, spring or fall: ${id}`);
    }
    // Text such as "false" would count as true.
    if (typeof member.sample !== 'boolean' || typeof member.active !== 'boolean') {
      throw new Error(`sample and active must be true or false, without quotes: ${id}`);
    }
  }
  return registry;
}

/** Everyone in the member file, plus the placeholders. */
export const registry: Registry = {
  members: [...validateRegistry(data as Registry).members, ...placeholders],
};
