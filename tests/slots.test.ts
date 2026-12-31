import assert from 'node:assert/strict';
import test from 'node:test';
import { TAU } from '../src/lib/loop.ts';
import { angleOf, personAt, slotCount, slotOf } from '../src/lib/slots.ts';

test('everyone has their own circle, in order, and can be picked', () => {
  for (const people of [1, 2, 4, 10, 20, 35, 36, 37, 300]) {
    const slots = Array.from({ length: people }, (_, i) => slotOf(i, people));
    assert.ok(
      slots.every((slot, i) => slot < slotCount(people) && (i === 0 || slot > slots[i - 1])),
    );
    slots.forEach((_, i) => {
      assert.equal(personAt(angleOf(i, people), people), i);
      assert.equal(personAt(angleOf(i, people) - TAU, people), i);
    });
  }
});

test('empty circles are never picked, only people close by', () => {
  // With four people, halfway between two of them there are only empty circles.
  assert.equal(personAt(TAU / 8, 4), null);
  assert.equal(personAt(Math.PI, 1), null);
  // With a full ring there is always someone.
  for (let i = 0; i < 100; i++) assert.notEqual(personAt((i / 100) * TAU, 36), null);
});

test('a finger always finds the closest person', () => {
  assert.equal(personAt(TAU / 8 - 0.05, 4, Infinity), 0);
  assert.equal(personAt(TAU / 8 + 0.05, 4, Infinity), 1);
  assert.equal(personAt(-0.05, 4, Infinity), 0);
  assert.equal(personAt(Math.PI, 1, Infinity), 0);
});
