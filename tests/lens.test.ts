import assert from 'node:assert/strict';
import test from 'node:test';
import { createLens, wrap } from '../src/lib/lens.ts';
import { TAU } from '../src/lib/loop.ts';

const close = (a: number, b: number, message?: string) =>
  assert.ok(Math.abs(wrap(a - b)) < 1e-6, message ?? `${a} is not ${b}`);

test('the lens keeps everyone in order, and back undoes out', () => {
  for (const count of [36, 57, 120, 300]) {
    for (const power of [0, 0.5, 1]) {
      const focus = 2;
      const lens = createLens(count, focus, power);
      close(lens.out(focus), focus);
      let last = -Infinity;
      for (let i = 0; i <= 600; i++) {
        const angle = focus - Math.PI + (i / 600) * TAU;
        const seen = lens.out(angle);
        assert.ok(seen > last, `${count} people, power ${power}, step ${i}`);
        last = seen;
        close(lens.back(seen), angle);
      }
    }
  }
});

test('people under the lens get enough room, whatever the size of the ring', () => {
  for (const count of [36, 60, 120, 300]) {
    const gap = TAU / count;
    for (const peaked of [false, true]) {
      const lens = createLens(count, 0, 1, peaked);
      assert.ok(lens.out(gap) > 0.08);
      assert.equal(lens.swell(0), 1);
      assert.ok(lens.swell(gap) < 1);
      assert.equal(lens.swell(Math.PI), 0);
    }
  }
});
