import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addMember,
  findDifference,
  format,
  readApplication,
  readChangeRequest,
  reapply,
  reply,
  RequestError,
  updateMember,
} from '../scripts/requests.ts';
import { validateRegistry, type Registry } from '../src/lib/members.ts';

const answers = {
  Name: 'Ada Example',
  Website: 'https://www.ada.example/',
  'Math program': 'Pure Math',
  'Graduation year': '2028',
  'Graduation term': 'Fall',
};
/** The text of an issue made with the join form. */
const issue = (changes: Partial<Record<keyof typeof answers, string>> = {}) =>
  Object.entries({ ...answers, ...changes })
    .map(([label, answer]) => `### ${label}\n\n${answer}`)
    .join('\n\n') + '\n\n### Please confirm\n\n- [x] Yes';
/** Adds people one after another, with the same answers but different websites. */
const join = (data: Registry, ...websites: string[]) =>
  websites.reduce((all, Website) => addMember(all, readApplication(issue({ Website }))), data);
const empty: Registry = { members: [] };

test('an approved request becomes a member, with their address as the id', () => {
  const data = addMember(empty, readApplication(issue()));
  assert.deepEqual(data.members, [
    {
      id: 'ada.example',
      name: 'Ada Example',
      website: 'https://www.ada.example/',
      program: 'Pure Math',
      graduationYear: 2028,
      graduationTerm: 'fall',
      sample: false,
      active: true,
    },
  ]);
  assert.deepEqual(validateRegistry(JSON.parse(format(data))), data);
  assert.deepEqual(readApplication(issue().replaceAll('\n', '\r\n')), readApplication(issue()));
});

test('the questions on the join form are the ones the script reads', () => {
  const form = readFileSync(new URL('../.github/ISSUE_TEMPLATE/join.yml', import.meta.url), 'utf8');
  for (const label of Object.keys(answers)) assert.ok(form.includes(`label: ${label}\n`), label);
});

test('people on a shared domain get different ids, and nobody joins twice', () => {
  const data = join(
    empty,
    'https://uwaterloo.ca/~ada',
    'https://uwaterloo.ca/~Bob/',
    'https://cy.github.io',
    'https://medium.com/@dee',
    'https://math.example/%7Eeve/home/',
  );
  assert.deepEqual(
    data.members.map((m) => m.id),
    [
      'uwaterloo.ca/~ada',
      'uwaterloo.ca/~bob',
      'cy.github.io',
      'medium.com/@dee',
      'math.example/~eve/home',
    ],
  );
  data.members[2].active = false;
  for (const again of [
    'https://www.uwaterloo.ca/~ada/',
    'https://cy.github.io/',
    'https://uwaterloo.ca/~ADA',
    "https://uwaterloo.ca/it's",
  ])
    assert.throws(() => join(data, again), RequestError);
});

test('an id already chosen is kept unless someone took it', () => {
  const application = readApplication(issue());
  assert.equal(addMember(empty, application, 'ada').members[0].id, 'ada');
  assert.equal(
    addMember(join(empty, 'https://bob.example'), application, 'bob.example').members[1].id,
    'ada.example',
  );
});

test('bad answers are turned down without repeating them', () => {
  const bad: Parameters<typeof issue>[0][] = [
    ...[
      '',
      'ada.example',
      'http://ada.example',
      'javascript:alert(1)',
      'https://me:pw@ada.example',
      'https://127.0.0.1',
      'https://[::1]/',
      'https://localhost',
      'https://ada.example:8080',
      'https://ada.example/$(id) `id`',
    ].map((Website) => ({ Website })),
    { Name: '_No response_' },
    { Name: 'x'.repeat(81) },
    { 'Graduation year': '28' },
    { 'Graduation year': '2028 or so' },
    { 'Graduation term': 'Summer' },
  ];
  for (const changes of bad)
    assert.throws(
      () => readApplication(issue(changes)),
      (error: Error) =>
        error instanceof RequestError && !/ada\.example|alert|\$\(/.test(error.message),
      JSON.stringify(changes),
    );
  assert.throws(() => readApplication('Hello'), RequestError);
});

test('hidden characters and line breaks are cleaned out of names', () => {
  assert.equal(readApplication(issue({ Name: 'Ada\u202e\n\u200b Example' })).name, 'Ada Example');
});

const change = (answers: Record<string, string>) =>
  Object.entries({
    'Website you joined with': 'ada.example',
    'Type of request': 'Change my details',
    ...answers,
  })
    .map(([label, answer]) => `### ${label}\n\n${answer}`)
    .join('\n\n');
const update = (data: Registry, answers: Record<string, string>) => {
  const { id, changes } = readChangeRequest(change(answers));
  return updateMember(data, id, changes);
};
const two = join(empty, 'https://ada.example', 'https://bob.example');

test('the questions on the change form are the ones the script reads', () => {
  const form = readFileSync(
    new URL('../.github/ISSUE_TEMPLATE/change.yml', import.meta.url),
    'utf8',
  );
  for (const label of [
    'Website you joined with',
    'Type of request',
    'New name',
    'New website',
    'New math program',
    'New graduation year',
    'New graduation term',
  ])
    assert.ok(form.includes(`label: ${label}\n`), label);
  for (const option of ['Change my details', 'Leave the ring', 'Winter', 'Spring', 'Fall'])
    assert.ok(form.includes(`- ${option}\n`), option);
});

test('a member can change any detail, and blanks and their id stay the same', () => {
  const [ada, bob] = two.members;
  assert.deepEqual(
    update(two, {
      'Website you joined with': 'Ada.example',
      'New website': 'https://ada.dev',
      'New name': '_No response_',
      'New graduation term': '_No response_',
    }).members,
    [{ ...ada, website: 'https://ada.dev/' }, bob],
  );
  assert.deepEqual(
    update(two, {
      'New name': 'Ada E.',
      'New math program': 'Statistics',
      'New graduation year': '2029',
      'New graduation term': 'Winter',
    }).members[0],
    {
      ...ada,
      name: 'Ada E.',
      program: 'Statistics',
      graduationYear: 2029,
      graduationTerm: 'winter',
    },
  );
});

test('a member id can be written as a web address', () => {
  const data = join(empty, 'https://uwaterloo.ca/~ada', 'https://uwaterloo.ca/~bob');
  const id = 'https://www.uwaterloo.ca/~Bob/';
  assert.equal(
    update(data, { 'Website you joined with': id, 'New name': 'Bob' }).members[1].name,
    'Bob',
  );
});

test('leaving keeps the record and ignores the other answers', () => {
  const left = update(two, { 'Type of request': 'Leave the ring', 'New name': 'Someone else' });
  assert.deepEqual(left.members, [{ ...two.members[0], active: false }, two.members[1]]);
  assert.throws(() => update(left, { 'Type of request': 'Leave the ring' }), RequestError);
});

test('changes that make no sense are turned down', () => {
  for (const answers of [
    {},
    { 'New name': 'Ada Example' },
    { 'New website': 'http://ada.dev' },
    { 'New website': 'https://www.bob.example' },
    { 'New graduation year': '28' },
    { 'New name': 'x'.repeat(81) },
    { 'Type of request': 'Delete everyone' },
    { 'Website you joined with': 'cy.example', 'New name': 'Cy' },
    { 'Website you joined with': '_No response_', 'New name': 'Cy' },
  ] as Record<string, string>[])
    assert.throws(() => update(two, answers), RequestError, JSON.stringify(answers));
});

test('a waiting request is redone on a newer list without undoing other changes', () => {
  const renamed = findDifference(two, update(two, { 'New name': 'Ada E.' }));
  const joined = findDifference(two, join(two, 'https://cy.example'));
  const left = findDifference(two, update(two, { 'Type of request': 'Leave the ring' }));
  assert.deepEqual([renamed.kind, joined.kind, left.kind], ['update', 'add', 'remove']);

  const all = [renamed, joined, left].reduce(reapply, two);
  assert.deepEqual(
    all.members.map((m) => [m.id, m.name, m.active]),
    [
      ['ada.example', 'Ada E.', false],
      ['bob.example', 'Ada Example', true],
      ['cy.example', 'Ada Example', true],
    ],
  );
  assert.throws(() => reapply(all, left), RequestError);
  assert.throws(() => findDifference(two, two));
});

test('the reply has the links from the README with their website filled in', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const text = reply(readme, { kind: 'add', member: two.members[0] });
  assert.ok(
    text.includes('/prev/ada.example"') &&
      text.includes('/next/ada.example"') &&
      !text.includes('your-site-here'),
  );
  assert.match(text, /```html\n<div [\s\S]*\/logo-light\.svg"[\s\S]*\n<\/div>\n```/);
  assert.match(
    reply(readme, { kind: 'update', member: two.members[0] }),
    /joined with, `ada\.example`/,
  );
  assert.match(reply(readme, { kind: 'remove', member: two.members[0] }), /You've left/);
});
