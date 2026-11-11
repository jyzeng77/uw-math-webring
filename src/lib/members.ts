import data from '../data/members.json' with { type: 'json' };
export type Status = 'undergraduate' | 'graduate' | 'alumni';
export interface Member { id: string; name: string; website: string; program: string; status: Status; graduationYear?: number; bio: string; tags: string[]; sample: boolean; active: boolean }
export interface Registry { members: Member[]; order: string[] }
export function validateRegistry(value: Registry): Registry {
  const ids = new Set<string>();
  for (const member of value.members) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(member.id) || ids.has(member.id)) throw new Error('Member IDs must be unique stable slugs');
    ids.add(member.id);
    const url = new URL(member.website);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Member websites must use HTTPS without credentials');
    if (!['undergraduate', 'graduate', 'alumni'].includes(member.status)) throw new Error('Invalid member status');
  }
  if (new Set(value.order).size !== value.order.length || value.order.some(id => !ids.has(id))) throw new Error('Order contains duplicate or unknown IDs');
  if (value.members.some(member => member.active && !value.order.includes(member.id))) throw new Error('Every active member must be in the navigation order');
  return value;
}
export const registry = validateRegistry(data as Registry);
export const members = registry.members.filter(member => member.active);
export const statusLabels: Record<Status, string> = { undergraduate: 'Undergraduate', graduate: 'Graduate', alumni: 'Alumni' };
export const statusColors: Record<Status, string> = { undergraduate: '#bf4969', graduate: '#b18336', alumni: '#477d71' };
