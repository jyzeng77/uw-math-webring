import assert from 'node:assert/strict';
import test from 'node:test';
import { byYear } from '../src/lib/loop.ts';
import { crowd, person } from './helpers.ts';

test('sorting by year keeps classmates in the order they joined, and leaves the original alone', () => {
  const members = [person('c', 2028), person('b', 2020), person('a', 2028), person('d', 2024)];
  assert.deepEqual(
    byYear(members).map((m) => m.id),
    ['b', 'd', 'c', 'a'],
  );
  assert.deepEqual(
    members.map((m) => m.id),
    ['c', 'b', 'a', 'd'],
  );
  assert.equal(byYear(crowd(80).members).length, 80);
});
