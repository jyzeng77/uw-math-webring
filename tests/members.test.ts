import assert from 'node:assert/strict';
import test from 'node:test';
import { handleNavigation } from '../server/navigation.ts';
import { placeholders } from '../src/data/placeholders.ts';
import { registry, validateRegistry } from '../src/lib/members.ts';
import { person, request } from './helpers.ts';

test('placeholders are marked, have their own ids and are reached on this site', () => {
  assert.equal(new Set(registry.members.map((m) => m.id)).size, registry.members.length);
  for (const { id, sample, website } of placeholders) {
    assert.ok(sample);
    assert.equal(website, `/${id}`);
    // Real ids start with a domain, so they always have a dot and can't clash.
    assert.ok(!id.includes('.'));
  }
  const data = { members: [person('a', 2010), placeholders[0]] };
  assert.equal(handleNavigation(request('/next/a'), data)?.headers.get('Location'), '/x');
});

test('the member file is turned down if any part of it would break the site', () => {
  const bad = { name: '', program: undefined, website: 'a.example', active: 'false', sample: 0 };
  for (const [key, value] of Object.entries(bad))
    assert.throws(() => validateRegistry({ members: [{ ...person('a'), [key]: value }] }), /: a$/);
});

test('registry rejects unsafe URLs, duplicate ids and bad years', () => {
  assert.throws(() =>
    validateRegistry({ members: [{ ...person('a'), website: 'javascript:alert(1)' }] }),
  );
  assert.throws(() => validateRegistry({ members: [person('a'), person('a')] }));
  assert.throws(() => validateRegistry({ members: [person('a', 27)] }));
  assert.throws(() =>
    validateRegistry({ members: [{ ...person('a'), graduationTerm: 'summer' as never }] }),
  );
});
