import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addMember, format, JoinError, readApplication, reply } from '../scripts/join.ts';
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

test('an approved request becomes a member, with their domain as the id', () => {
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

test('the questions on the form are the ones the script reads', () => {
  const form = readFileSync(new URL('../.github/ISSUE_TEMPLATE/join.yml', import.meta.url), 'utf8');
  for (const label of Object.keys(answers)) assert.ok(form.includes(`label: ${label}\n`), label);
});

test('people on a shared domain get different ids, and nobody joins twice', () => {
  const data = join(
    empty,
    'https://uwaterloo.ca/~ada',
    'https://uwaterloo.ca/~Bob/',
    'https://cy.github.io',
  );
  assert.deepEqual(
    data.members.map((m) => m.id),
    ['uwaterloo.ca', 'uwaterloo.ca-bob', 'cy.github.io'],
  );
  data.members[2].active = false;
  for (const again of [
    'https://www.uwaterloo.ca/~ada/',
    'https://cy.github.io/',
    'https://uwaterloo.ca/',
  ])
    assert.throws(() => join(data, again), JoinError);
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
        error instanceof JoinError && !/ada\.example|alert|\$\(/.test(error.message),
      JSON.stringify(changes),
    );
  assert.throws(() => readApplication('Hello'), JoinError);
});

test('hidden characters and line breaks are cleaned out of names', () => {
  assert.equal(readApplication(issue({ Name: 'Ada\u202e\n\u200b Example' })).name, 'Ada Example');
});

test('the reply has the links from the README with the id filled in', () => {
  const text = reply(readFileSync(new URL('../README.md', import.meta.url), 'utf8'), 'ada.example');
  assert.ok(
    text.includes('/prev/ada.example">') &&
      text.includes('/next/ada.example">') &&
      !text.includes('your-id'),
  );
  assert.match(text, /```html\n<nav[\s\S]*\n<\/nav>\n```/);
});
