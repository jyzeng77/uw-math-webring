import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLabels, updateLabels } from '../src/lib/labels.ts';

const degrees = (angle: number) => (angle * Math.PI) / 180;

test('names start the right way up on both sides', () => {
  const labels = createLabels([degrees(90), degrees(-90)]);
  assert.deepEqual(
    labels.map(({ flipped }) => flipped),
    [false, true],
  );
});

test('a name near the top keeps its direction, whichever side it came from', () => {
  for (const from of [-90, 90]) {
    const [label] = createLabels([degrees(from)]);
    for (const at of [0, 20, -20, 5, 180, 160, 200]) {
      assert.equal(updateLabels([label], [degrees(at)], 1000), false);
      assert.deepEqual(label, { flipped: from < 0, shown: 1 });
    }
  }
});

test('a name well past the top fades out, turns around and fades back in', () => {
  const labels = createLabels([degrees(-90)]);
  const seen: string[] = [];
  let changing = true;
  for (let i = 0; changing && i < 50; i++) {
    const before = labels[0].flipped;
    changing = updateLabels(labels, [degrees(45)], 16);
    if (labels[0].flipped !== before) seen.push(`turned at ${labels[0].shown < 0.2}`);
  }
  assert.deepEqual(seen, ['turned at true']);
  assert.deepEqual(labels[0], { flipped: false, shown: 1 });
});
