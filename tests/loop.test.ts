import assert from 'node:assert/strict';
import test from 'node:test';
import { arrange, heightAt } from '../src/lib/loop.ts';
import { crowd, date, order, person } from './helpers.ts';

test('ring order does not depend on the order of the file', () => {
  const data = crowd(30);
  assert.deepEqual(order({ members: [...data.members].reverse() }), order(data));
});

test('ring order survives the tiny rounding differences between browsers and the server', () => {
  const { acos } = Math;
  const samples = [
    { members: [2018, 2024, 2028, 2030].map((year, i) => person(`p${i}`, year)) },
    ...[4, 7, 12, 40].map(crowd),
  ];
  const orders = [-1, 0, 1].map((way) => {
    let calls = 0;
    Math.acos = (x) => acos(x) + way * (calls++ % 2 ? 1e-15 : -1e-15);
    try {
      return samples.map(order);
    } finally {
      Math.acos = acos;
    }
  });
  assert.deepEqual(orders[0], orders[1]);
  assert.deepEqual(orders[2], orders[1]);
});

test('alumni sit above the line and students below it, on the line itself', () => {
  for (const n of [2, 12, 80]) {
    const loop = arrange(crowd(n).members, date);
    loop.ring.forEach((m, i) =>
      assert.equal(
        heightAt(loop, loop.angles[i]) > 0,
        m.graduationYear <= 2026,
        `${m.id} ${m.graduationYear}`,
      ),
    );
    assert.ok(loop.angles.every((a, i) => i === 0 || a > loop.angles[i - 1]));
  }
});

test('a class moves above the line in July', () => {
  const members = [person('a', 2020), person('b', 2027)];
  const height = (day: string) => {
    const loop = arrange(members, new Date(day));
    return heightAt(loop, loop.angles[loop.ring.findIndex((m) => m.id === 'b')]);
  };
  assert.ok(height('2027-06-30T12:00:00Z') < 0);
  assert.ok(height('2027-07-01T12:00:00Z') > 0);
});
