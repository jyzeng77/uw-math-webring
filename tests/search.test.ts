import assert from 'node:assert/strict';
import test from 'node:test';
import { matcher } from '../src/lib/search.ts';
import { person } from './helpers.ts';

test('search takes text or an interval of years', () => {
  const years = (q: string) => [2026, 2027, 2028, 2029].filter((y) => matcher(q)(person('a', y)));
  assert.deepEqual(years('[2027, 2029)'), [2027, 2028]);
  assert.deepEqual(years('(2027,2029]'), [2028, 2029]);
  assert.deepEqual(years('2028'), [2028]);
  assert.ok(matcher('PURE')(person('a')));
  assert.ok(matcher('a.example')(person('a')));
  assert.ok(!matcher('zzz')(person('a')));
});
