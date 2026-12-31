import assert from 'node:assert/strict';
import test from 'node:test';
import { handleNavigation, resolveNeighbor } from '../server/navigation.ts';
import { placeholders } from '../src/data/placeholders.ts';
import { inRing } from '../src/lib/loop.ts';
import type { Member } from '../src/lib/members.ts';
import { crowd, date, order, person, request } from './helpers.ts';

test('stepping visits everyone once and returns to the start, both ways', () => {
  for (const n of [2, 3, 7, 8, 12, 39, 40, 80]) {
    const data = crowd(n);
    for (const direction of ['next', 'prev'] as const) {
      const seen = new Set<string>();
      let id = 'p0';
      do {
        seen.add(id);
        id = resolveNeighbor(data, id, direction, date)!.id;
      } while (!seen.has(id));
      assert.equal(id, 'p0');
      assert.equal(seen.size, n);
    }
  }
});

test('people who left are skipped, and their old links still lead into the ring', () => {
  const data = crowd(12);
  for (const gone of data.members) {
    gone.active = false;
    for (const direction of ['next', 'prev'] as const) {
      const response = handleNavigation(request(`/${direction}/${gone.id}`), data)!;
      assert.equal(response.status, 302);
      assert.notEqual(response.headers.get('Location'), gone.website);
      for (const other of data.members.filter((m) => m.active))
        assert.notEqual(resolveNeighbor(data, other.id, direction, date)?.id, gone.id);
    }
    gone.active = true;
  }
});

test('placeholders leave at five real members, and their links then lead to real people', () => {
  const real = Array.from({ length: 5 }, (_, i) => ({
    ...person(`r${i}`, 2020 + 2 * i),
    sample: false,
  }));
  const ids = (members: Member[]) => inRing(members).map((m) => m.id);
  assert.deepEqual(ids([...real.slice(1), ...placeholders]), [
    'r1',
    'r2',
    'r3',
    'r4',
    'x',
    'y',
    'z',
  ]);
  assert.deepEqual(ids([...real, ...placeholders]), ['r0', 'r1', 'r2', 'r3', 'r4']);
  // Someone who left doesn't count towards the five.
  assert.ok(ids([{ ...real[0], active: false }, ...real.slice(1), ...placeholders]).includes('x'));
  const data = { members: [...real, ...placeholders] };
  for (const { id } of data.members)
    for (const direction of ['next', 'prev'] as const) {
      assert.equal(resolveNeighbor(data, id, direction, date)?.sample, false, `${direction} ${id}`);
    }
});

test('joining needs no change to existing links', () => {
  const data = crowd(12);
  data.members.push(person('new'));
  const ring = order(data),
    before = ring[(ring.indexOf('new') + ring.length - 1) % ring.length];
  assert.equal(resolveNeighbor(data, before, 'next', date)?.id, 'new');
});

test('rings of zero and one', () => {
  assert.equal(handleNavigation(request('/next/a'), { members: [] })?.status, 404);
  const alone = person('a'),
    left = { ...person('b'), active: false };
  assert.equal(resolveNeighbor({ members: [alone] }, 'a', 'next', date)?.id, 'a');
  assert.equal(resolveNeighbor({ members: [alone, left] }, 'b', 'prev', date)?.id, 'a');
  assert.equal(resolveNeighbor({ members: [left] }, 'b', 'next', date), null);
});

test('unknown and malformed ids get a 404; other paths pass through', () => {
  for (const path of ['/next/nobody', '/next/', '/next/a/b', '/prev/%3Cscript%3E'])
    assert.equal(handleNavigation(request(path), crowd(3))?.status, 404);
  assert.equal(handleNavigation(request('/'), crowd(3)), null);
});

test('a domain works as an id', () => {
  const data = { members: [person('alice.com'), person('bob.github.io')] };
  assert.equal(
    handleNavigation(request('/next/alice.com'), data)?.headers.get('Location'),
    'https://bob.github.io.example/',
  );
  assert.equal(
    handleNavigation(request('/prev/bob.github.io/'), data)?.headers.get('Location'),
    'https://alice.com.example/',
  );
});

test('redirects are temporary and uncacheable; HEAD has no body', async () => {
  const data = crowd(3),
    response = handleNavigation(request('/next/p0'), data)!;
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Location'), resolveNeighbor(data, 'p0', 'next')?.website);
  assert.equal(await handleNavigation(request('/next/invalid', 'HEAD'), data)!.text(), '');
  assert.equal(handleNavigation(request('/next/p0', 'POST'), data)?.status, 405);
});

test('deployment adapter answers ring links itself and passes other requests to assets', async () => {
  const { default: worker } = await import('../server/worker.ts');
  let assetRequests = 0;
  const env = {
    ASSETS: {
      fetch: async () => {
        assetRequests++;
        return new Response('assets');
      },
    },
  };
  assert.equal((await worker.fetch(request('/next/nobody'), env)).status, 404);
  assert.equal(assetRequests, 0);
  assert.equal(await (await worker.fetch(request('/'), env)).text(), 'assets');
});
