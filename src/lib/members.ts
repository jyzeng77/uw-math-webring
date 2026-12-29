import data from '../data/members.json' with { type: 'json' };

export interface Member {
  /** Permanent. Never change or reuse it: people's embeds point to it. */
  id: string;
  name: string;
  website: string;
  program: string;
  /** Actual or expected. Decides where the member sits on the loop. */
  graduationYear: number;
  /** Placeholder profile, not a real person. */
  sample: boolean;
  /** false = left the ring. Keep the record so their old links still work. */
  active: boolean;
}
export interface Registry { members: Member[] }

export function validateRegistry(value: Registry): Registry {
  const ids = new Set<string>();
  for (const member of value.members) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(member.id) || ids.has(member.id)) throw new Error(`Member IDs must be unique lowercase slugs: ${member.id}`);
    ids.add(member.id);
    const url = new URL(member.website);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error(`Member websites must use HTTPS without credentials: ${member.id}`);
    if (!Number.isInteger(member.graduationYear) || member.graduationYear < 1950 || member.graduationYear > 2100) throw new Error(`Graduation year must be a four-digit year: ${member.id}`);
  }
  return value;
}

export const registry = validateRegistry(data as Registry);
