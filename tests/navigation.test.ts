import assert from 'node:assert/strict';
import test from 'node:test';
import { handleNavigation } from '../server/navigation.ts';
import { placeholders } from '../src/data/placeholders.ts';
import { inRing, neighbor } from '../src/lib/loop.ts';
import type { Member } from '../src/lib/members.ts';
import { crowd, person, request } from './helpers.ts';

test('stepping visits everyone once and returns to the start, both ways', () => {
  for (const n of [2, 3, 7, 8, 12, 39, 40, 80]) {
    const data = crowd(n);
    for (const step of [1, -1] as const) {
      const seen = new Set<string>();
      let id = 'p0';
      do {
        seen.add(id);
        id = neighbor(data.members, id, step)!.id;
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
        assert.notEqual(
          neighbor(data.members, other.id, direction === 'next' ? 1 : -1)?.id,
          gone.id,
        );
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
    for (const step of [1, -1] as const) {
      assert.equal(neighbor(data.members, id, step)?.sample, false, `${step} ${id}`);
    }
});

test('next and previous follow the order people joined, whatever their year', () => {
  const members = [person('a', 2030), person('b', 2018), person('c', 2025)];
  const ids = (step: 1 | -1) => members.map(({ id }) => neighbor(members, id, step)?.id);
  assert.deepEqual(ids(1), ['b', 'c', 'a']);
  assert.deepEqual(ids(-1), ['c', 'a', 'b']);

  // Someone new goes between the newest member and the first.
  members.push(person('d', 2010));
  assert.deepEqual(ids(1), ['b', 'c', 'd', 'a']);

  // Someone who left still has the neighbours they had.
  members[1].active = false;
  assert.deepEqual(ids(1), ['c', 'c', 'd', 'a']);
  assert.deepEqual(ids(-1), ['d', 'a', 'a', 'c']);
});

test('rings of zero and one', () => {
  assert.equal(handleNavigation(request('/next/a'), { members: [] })?.status, 404);
  const alone = person('a'),
    left = { ...person('b'), active: false };
  assert.equal(neighbor([alone], 'a', 1)?.id, 'a');
  assert.equal(neighbor([alone, left], 'b', -1)?.id, 'a');
  assert.equal(neighbor([left], 'b', 1), null);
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

test('people who share a domain have their own links', () => {
  const ids = ['uwaterloo.ca', 'uwaterloo.ca/~ada', 'uwaterloo.ca/~bob'];
  const data = {
    members: ids.map((id, i) => ({ ...person(id), website: `https://p${i}.example/` })),
  };
  const next = (path: string) =>
    handleNavigation(request(`/next/${path}`), data)?.headers.get('Location');
  assert.equal(next('uwaterloo.ca'), 'https://p1.example/');
  for (const path of ['uwaterloo.ca/~ada', 'uwaterloo.ca/~ada/', 'uwaterloo.ca/%7EAda'])
    assert.equal(next(path), 'https://p2.example/', path);
  // Members fill in their own address, so it works however they write it.
  for (const path of [
    'https://uwaterloo.ca/~ada',
    'https:/uwaterloo.ca/~ada',
    'http://www.uwaterloo.ca/~ada/',
    'www.UWaterloo.ca/~Ada',
    'https%3A%2F%2Fuwaterloo.ca%2F~ada',
  ])
    assert.equal(next(path), 'https://p2.example/', path);
  for (const path of ['https://', 'www.', 'https://evil.example'])
    assert.equal(next(path), null, path);
  assert.equal(next('uwaterloo.ca/~bob'), 'https://p0.example/');
  assert.equal(next('uwaterloo.ca/~cy'), null);
});

test('redirects are temporary and uncacheable; HEAD has no body', async () => {
  const data = crowd(3),
    response = handleNavigation(request('/next/p0'), data)!;
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Location'), neighbor(data.members, 'p0', 1)?.website);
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
