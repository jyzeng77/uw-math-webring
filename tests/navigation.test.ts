import test from 'node:test';
import assert from 'node:assert/strict';
import { handleNavigation, resolveNeighbor } from '../server/navigation';
import { placeholders } from '../src/data/placeholders';
import { arrange, heightAt, inRing } from '../src/lib/loop';
import { registry, validateRegistry, type Member, type Registry } from '../src/lib/members';
import { matcher } from '../src/lib/search';

const date = new Date('2026-12-29T12:00:00Z');
const person = (id: string, graduationYear = 2027): Member => ({ id, name: id, website: `https://${id}.example/`, program: 'Pure Math', graduationYear, graduationTerm: 'spring', sample: true, active: true });
const crowd = (n: number): Registry => ({ members: Array.from({ length: n }, (_, i) => person(`p${i}`, 2012 + (i * 7) % 20)) });
const request = (path: string, method = 'GET') => new Request(`https://ring.example${path}`, { method });
const order = (data: Registry) => arrange(data.members.filter(m => m.active), date).ring.map(m => m.id);

test('stepping visits everyone once and returns to the start, both ways', () => {
  for (const n of [2, 3, 7, 8, 12, 39, 40, 80]) {
    const data = crowd(n);
    for (const direction of ['next', 'prev'] as const) {
      const seen = new Set<string>();
      let id = 'p0';
      do { seen.add(id); id = resolveNeighbor(data, id, direction, date)!.id; } while (!seen.has(id));
      assert.equal(id, 'p0'); assert.equal(seen.size, n);
    }
  }
});
test('ring order does not depend on the order of the file', () => {
  const data = crowd(30);
  assert.deepEqual(order({ members: [...data.members].reverse() }), order(data));
});
test('ring order survives the tiny rounding differences between browsers and the server', () => {
  const { acos } = Math;
  const samples = [{ members: [2018, 2024, 2028, 2030].map((year, i) => person(`p${i}`, year)) }, ...[4, 7, 12, 40].map(crowd)];
  const orders = [-1, 0, 1].map(way => {
    let calls = 0;
    Math.acos = x => acos(x) + way * (calls++ % 2 ? 1e-15 : -1e-15);
    try { return samples.map(order); } finally { Math.acos = acos; }
  });
  assert.deepEqual(orders[0], orders[1]); assert.deepEqual(orders[2], orders[1]);
});
test('alumni sit above the line and students below it, on the line itself', () => {
  for (const n of [2, 12, 80]) {
    const loop = arrange(crowd(n).members, date);
    loop.ring.forEach((m, i) => assert.equal(heightAt(loop, loop.angles[i]) > 0, m.graduationYear <= 2026, `${m.id} ${m.graduationYear}`));
    assert.ok(loop.angles.every((a, i) => i === 0 || a > loop.angles[i - 1]));
  }
});
test('a class moves above the line in July', () => {
  const members = [person('a', 2020), person('b', 2027)];
  const height = (day: string) => { const loop = arrange(members, new Date(day)); return heightAt(loop, loop.angles[loop.ring.findIndex(m => m.id === 'b')]); };
  assert.ok(height('2027-06-30T12:00:00Z') < 0); assert.ok(height('2027-07-01T12:00:00Z') > 0);
});
test('people who left are skipped, and their old links still lead into the ring', () => {
  const data = crowd(12);
  for (const gone of data.members) {
    gone.active = false;
    for (const direction of ['next', 'prev'] as const) {
      const response = handleNavigation(request(`/${direction}/${gone.id}`), data)!;
      assert.equal(response.status, 302);
      assert.notEqual(response.headers.get('Location'), gone.website);
      for (const other of data.members.filter(m => m.active)) assert.notEqual(resolveNeighbor(data, other.id, direction, date)?.id, gone.id);
    }
    gone.active = true;
  }
});
test('placeholders leave at five real members, and their links then lead to real people', () => {
  const real = Array.from({ length: 5 }, (_, i) => ({ ...person(`r${i}`, 2020 + 2 * i), sample: false }));
  const ids = (members: Member[]) => inRing(members).map(m => m.id);
  assert.deepEqual(ids([...real.slice(1), ...placeholders]), ['r1', 'r2', 'r3', 'r4', 'x', 'y', 'z']);
  assert.deepEqual(ids([...real, ...placeholders]), ['r0', 'r1', 'r2', 'r3', 'r4']);
  // Someone who left doesn't count towards the five.
  assert.ok(ids([{ ...real[0], active: false }, ...real.slice(1), ...placeholders]).includes('x'));
  const data = { members: [...real, ...placeholders] };
  for (const { id } of data.members) for (const direction of ['next', 'prev'] as const) {
    assert.equal(resolveNeighbor(data, id, direction, date)?.sample, false, `${direction} ${id}`);
  }
});
test('placeholders are marked, have their own ids and are reached on this site', () => {
  assert.equal(new Set(registry.members.map(m => m.id)).size, registry.members.length);
  for (const { id, sample, website } of placeholders) {
    assert.ok(sample); assert.equal(website, `/${id}`);
    // Real ids are domains, so they always have a dot and can't clash.
    assert.ok(!id.includes('.'));
  }
  const data = { members: [person('a', 2010), placeholders[0]] };
  assert.equal(handleNavigation(request('/next/a'), data)?.headers.get('Location'), '/x');
});
test('joining needs no change to existing links', () => {
  const data = crowd(12);
  data.members.push(person('new'));
  const ring = order(data), before = ring[(ring.indexOf('new') + ring.length - 1) % ring.length];
  assert.equal(resolveNeighbor(data, before, 'next', date)?.id, 'new');
});
test('rings of zero and one', () => {
  assert.equal(handleNavigation(request('/next/a'), { members: [] })?.status, 404);
  const alone = person('a'), left = { ...person('b'), active: false };
  assert.equal(resolveNeighbor({ members: [alone] }, 'a', 'next', date)?.id, 'a');
  assert.equal(resolveNeighbor({ members: [alone, left] }, 'b', 'prev', date)?.id, 'a');
  assert.equal(resolveNeighbor({ members: [left] }, 'b', 'next', date), null);
});
test('unknown and malformed ids get a 404; other paths pass through', () => {
  for (const path of ['/next/nobody', '/next/', '/next/a/b', '/prev/%3Cscript%3E']) assert.equal(handleNavigation(request(path), crowd(3))?.status, 404);
  assert.equal(handleNavigation(request('/'), crowd(3)), null);
});
test('a domain works as an id', () => {
  const data = { members: [person('alice.com'), person('bob.github.io')] };
  assert.equal(handleNavigation(request('/next/alice.com'), data)?.headers.get('Location'), 'https://bob.github.io.example/');
  assert.equal(handleNavigation(request('/prev/bob.github.io/'), data)?.headers.get('Location'), 'https://alice.com.example/');
});
test('redirects are temporary and uncacheable; HEAD has no body', async () => {
  const data = crowd(3), response = handleNavigation(request('/next/p0'), data)!;
  assert.equal(response.status, 302); assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Location'), resolveNeighbor(data, 'p0', 'next')?.website);
  assert.equal(await handleNavigation(request('/next/invalid', 'HEAD'), data)!.text(), '');
  assert.equal(handleNavigation(request('/next/p0', 'POST'), data)?.status, 405);
});
test('registry rejects unsafe URLs, duplicate ids and bad years', () => {
  assert.throws(() => validateRegistry({ members: [{ ...person('a'), website: 'javascript:alert(1)' }] }));
  assert.throws(() => validateRegistry({ members: [person('a'), person('a')] }));
  assert.throws(() => validateRegistry({ members: [person('a', 27)] }));
  assert.throws(() => validateRegistry({ members: [{ ...person('a'), graduationTerm: 'summer' as never }] }));
});
test('search takes text or an interval of years', () => {
  const years = (q: string) => [2026, 2027, 2028, 2029].filter(y => matcher(q)(person('a', y)));
  assert.deepEqual(years('[2027, 2029)'), [2027, 2028]);
  assert.deepEqual(years('(2027,2029]'), [2028, 2029]);
  assert.deepEqual(years('2028'), [2028]);
  assert.ok(matcher('PURE')(person('a'))); assert.ok(!matcher('zzz')(person('a')));
});
test('deployment adapter answers ring links itself and passes other requests to assets', async () => {
  const { default: worker } = await import('../server/worker');
  let assetRequests = 0;
  const env = { ASSETS: { fetch: async () => { assetRequests++; return new Response('assets'); } } };
  assert.equal((await worker.fetch(request('/next/nobody'), env)).status, 404);
  assert.equal(assetRequests, 0);
  assert.equal(await (await worker.fetch(request('/'), env)).text(), 'assets');
});
