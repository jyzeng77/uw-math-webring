import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  isId,
  terms,
  toId,
  validateRegistry,
  type Member,
  type Registry,
  type Term,
} from '../src/lib/members.ts';

/**
 * Adds, updates and removes members from approved requests. Run by .github/workflows/requests.yml.
 * Issue text can be written by anyone, so treat all of it as untrusted.
 *
 * The workflow runs this directly with Node, without installing anything, so it
 * can only use Node's own modules and files that do the same.
 */

/** Something the person asking can fix. The message is posted on their issue, so never quote their text in it. */
export class RequestError extends Error {}

/** What the applicant tells us about themselves. The rest of their member record is filled in here. */
export type Application = Omit<Member, 'id' | 'sample' | 'active'>;

/** What a member wants different about their record. Leaving the ring only sets `active` to false. */
export type Changes = Partial<Application & Pick<Member, 'active'>>;

/** The question that only the change form asks. */
const JOINED_WITH = 'Website you joined with';
const MAX_ANSWER_LENGTH = 80;
const MAX_WEBSITE_LENGTH = 200;
/** A public domain name, so not an IP address or a name like "localhost". */
const DOMAIN_NAME = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/;

/* Reading the request */

/** Checks the answers in a join request. The labels must match .github/ISSUE_TEMPLATE/join.yml. */
export function readApplication(body: string): Application {
  const answers = readAnswers(body);
  return {
    name: readText(answers, 'Name'),
    program: readText(answers, 'Math program'),
    website: readWebsite(answers.get('Website') ?? ''),
    graduationYear: readYear(readText(answers, 'Graduation year')),
    graduationTerm: readTerm(readText(answers, 'Graduation term')),
  };
}

/** Checks the answers in a request to change details or leave. The labels must match .github/ISSUE_TEMPLATE/change.yml. */
export function readChangeRequest(body: string): { id: string; changes: Changes } {
  const answers = readAnswers(body);
  // The website they joined with is their ID.
  const id = toId(readText(answers, JOINED_WITH, MAX_WEBSITE_LENGTH));
  const type = readText(answers, 'Type of request');
  if (type === 'Leave the ring') return { id, changes: { active: false } };
  if (type !== 'Change my details') {
    throw new RequestError('The type of request needs to be one of the choices on the form.');
  }

  // Anything left blank stays as it is.
  const changes: Changes = {};
  if (answers.get('New name')) changes.name = readText(answers, 'New name');
  if (answers.get('New website')) changes.website = readWebsite(answers.get('New website')!);
  if (answers.get('New math program')) changes.program = readText(answers, 'New math program');
  if (answers.get('New graduation year')) {
    changes.graduationYear = readYear(readText(answers, 'New graduation year'));
  }
  if (answers.get('New graduation term')) {
    changes.graduationTerm = readTerm(readText(answers, 'New graduation term'));
  }
  return { id, changes };
}

function readText(answers: Map<string, string>, label: string, maxLength = MAX_ANSWER_LENGTH) {
  const answer = answers.get(label);
  if (!answer) throw new RequestError(`The "${label}" answer is missing.`);
  if (answer.length > maxLength) {
    throw new RequestError(`The "${label}" answer is longer than ${maxLength} characters.`);
  }
  return answer;
}

/** Splits up the issue GitHub makes from the form: a "### Label" line, then the answer. */
function readAnswers(body: string) {
  const answers = new Map<string, string>();
  const sections = body.replace(/\r\n?/g, '\n').split(/^### /m).slice(1);
  for (const section of sections) {
    const [label, ...lines] = section.split('\n');
    const answer = toOneLine(lines.join('\n'));
    // The first one wins, so an answer containing "### Name" can't replace the real name.
    if (!answers.has(label.trim())) {
      answers.set(label.trim(), answer === '_No response_' ? '' : answer);
    }
  }
  return answers;
}

/** Replaces line breaks, control characters and invisible characters with single spaces. */
function toOneLine(text: string) {
  return text.replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim();
}

function readWebsite(answer: string) {
  const problem = new RequestError(
    'The website needs to be a full address that starts with https://, such as https://example.com.',
  );
  if (!/^https:\/\//i.test(answer) || /\s/.test(answer)) throw problem;
  if (answer.length > MAX_WEBSITE_LENGTH || !URL.canParse(answer)) throw problem;

  const url = new URL(answer);
  if (url.username || url.password || url.port || !DOMAIN_NAME.test(url.hostname)) throw problem;
  url.hash = '';
  return url.href;
}

function readYear(answer: string) {
  if (!/^(19[5-9]\d|20\d\d)$/.test(answer)) {
    throw new RequestError('The graduation year needs to be a four-digit year, such as 2028.');
  }
  return Number(answer);
}

function readTerm(answer: string) {
  const term = answer.toLowerCase() as Term;
  if (!terms.includes(term)) {
    throw new RequestError('The graduation term needs to be Winter, Spring or Fall.');
  }
  return term;
}

/* Changing the member list */

function domainOf(website: string) {
  return new URL(website).hostname.replace(/^www\./, '');
}

/** The part of an address that tells sites apart, ignoring "www." and any slash at the end. */
function siteKey(website: string) {
  const { pathname, search } = new URL(website);
  return domainOf(website) + pathname.replace(/\/+$/, '') + search;
}

/** Their full address without https:// or www, so people who share a domain have their own IDs. */
export function chooseId({ members }: Registry, website: string) {
  const id = toId(domainOf(website) + new URL(website).pathname);
  if (!isId(id) || members.some((member) => member.id === id)) {
    throw new RequestError(
      "This website's address can't be used in your links, or someone else's links already use it. A maintainer needs to sort it out by hand.",
    );
  }
  return id;
}

/** Adds someone to the end of the list. An ID that was already chosen is kept if it's still free. */
export function addMember(
  registry: Registry,
  application: Application,
  chosenId?: string,
): Registry {
  const { members } = registry;
  const site = siteKey(application.website);
  if (members.some((member) => siteKey(member.website) === site)) {
    throw new RequestError(
      'This website is already on the member list. If it is yours, use the change form to update your details. If you left and want to come back, a maintainer needs to add you back by hand.',
    );
  }

  const keepId = chosenId && !members.some((member) => member.id === chosenId);
  // Listed one by one to set the order in the file, and so nothing extra gets in.
  const member: Member = {
    id: keepId ? chosenId : chooseId(registry, application.website),
    name: application.name,
    website: application.website,
    program: application.program,
    graduationYear: application.graduationYear,
    graduationTerm: application.graduationTerm,
    sample: false,
    active: true,
  };
  return validateRegistry({ members: [...members, member] });
}

/** Changes someone's details, or marks them as having left. Their ID and place in the order stay the same. */
export function updateMember(registry: Registry, id: string, changes: Changes): Registry {
  const member = registry.members.find((member) => member.id === id);
  if (!member) {
    throw new RequestError(
      'No member joined with this website. It is the address after /next/ or /prev/ in the links on your website.',
    );
  }
  if (changes.active === false && !member.active) {
    throw new RequestError('This member has already left the ring.');
  }
  const { website } = changes;
  if (
    website &&
    registry.members.some(
      (other) => other !== member && siteKey(other.website) === siteKey(website),
    )
  ) {
    throw new RequestError('Another member already uses this website.');
  }

  const updated = { ...member, ...changes };
  if (same(updated, member)) {
    throw new RequestError(
      'The answers match what we already have, so there is nothing to change.',
    );
  }
  return validateRegistry({
    members: registry.members.map((other) => (other === member ? updated : other)),
  });
}

/** What a request did to the member file. `before` is missing when someone joined. */
export interface Difference {
  kind: 'add' | 'update' | 'remove';
  before?: Member;
  member: Member;
}

/** Finds the one member who differs between two copies of the member file. */
export function findDifference(before: Registry, after: Registry): Difference {
  const differences = after.members
    .map((member) => ({ member, before: before.members.find(({ id }) => id === member.id) }))
    .filter((pair) => !pair.before || !same(pair.before, pair.member));
  if (differences.length !== 1) {
    throw new Error(`Expected one changed member, not ${differences.length}`);
  }

  const [difference] = differences;
  const left = difference.before?.active && !difference.member.active;
  return { ...difference, kind: !difference.before ? 'add' : left ? 'remove' : 'update' };
}

/** Makes the same change to a newer copy of the member list, without undoing what changed since. */
export function reapply(registry: Registry, { before, member }: Difference): Registry {
  if (!before) return addMember(registry, member, member.id);
  const changes = Object.fromEntries(
    Object.entries(member).filter(([key, value]) => value !== before[key as keyof Member]),
  );
  return updateMember(registry, member.id, changes);
}

function same(a: Member, b: Member) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Writes the member file with one member per line, so changes are easy to review. */
export function format({ members }: Registry) {
  if (!members.length) return '{\n  "members": []\n}\n';
  const lines = members.map((member) => `    ${JSON.stringify(member)}`);
  return `{\n  "members": [\n${lines.join(',\n')}\n  ]\n}\n`;
}

/* Replying */

/** What to tell someone once their request is on the site. */
export function reply(readme: string, { kind, member: { id } }: Difference) {
  if (kind === 'add') return welcome(readme, id);
  if (kind === 'remove') {
    return `You've left the Waterloo Math Ring. Your name will be off the site in a few minutes, once it has updated.

You can take the links off your website whenever you like. Until then, they'll still lead to other members.
`;
  }
  return `Your details are updated. They'll be on the site in a few minutes.

The links on your website stay the same. They use the address you joined with, \`${id}\`.
`;
}

/** Stands for the member's own website in the README. */
const EXAMPLE_WEBSITE = 'your-site-here';

/** The welcome reply. The links come from the README, so there is one copy to update. */
function welcome(readme: string, id: string) {
  // The first HTML code block, which is indented because it's inside a list.
  const [, indent, block] = readme.match(/^( *)```html\n([\s\S]*?)^ *```/m) ?? [];
  if (!block?.includes(EXAMPLE_WEBSITE)) throw new Error('No links to copy in the README');
  const links = block.replace(new RegExp(`^${indent}`, 'gm'), '').replaceAll(EXAMPLE_WEBSITE, id);

  return `You're in the Waterloo Math Ring!

Add this to your website. The links will start working in a few minutes, once the site has updated.

\`\`\`html
${links}\`\`\`

If your website is dark, change \`logo-light\` to \`logo-dark\`. There's also \`logo-black\` and \`logo-white\`. Style it however you like, as long as the links stay the same. [The README](https://github.com/jyzeng77/uw-math-webring#your-widget) has the logo files, if you want to change them.
`;
}

/* Commands */

const MEMBER_FILE = new URL('../src/data/members.json', import.meta.url);
const README = new URL('../README.md', import.meta.url);

function readMembers(path: string | URL) {
  return JSON.parse(readFileSync(path, 'utf8')) as Registry;
}

/** Saves the new member list and returns what changed. */
function save(change: (registry: Registry) => Registry) {
  const before = readMembers(MEMBER_FILE);
  const after = change(before);
  writeFileSync(MEMBER_FILE, format(after));
  return findDifference(before, after);
}

/** Such as "Add ada.example". The workflow finds who sent a join request by looking for this in the commits. */
function titleOf({ kind, member }: Difference) {
  return `${{ add: 'Add', update: 'Update', remove: 'Remove' }[kind]} ${member.id}`;
}

/** Passes a value to later steps of the workflow. */
function setOutput(key: string, value: string) {
  appendFileSync(process.env.GITHUB_OUTPUT!, `${key}=${value}\n`);
}

/** `apply`: does what an approved request asks for, or outputs a problem for the person to fix. */
function apply() {
  // The event holds the request as it was when it was approved. Later edits don't count.
  const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, 'utf8'));
  const body: string = issue.body ?? '';
  try {
    const difference = save((registry) => {
      if (!readAnswers(body).has(JOINED_WITH)) return addMember(registry, readApplication(body));
      const { id, changes } = readChangeRequest(body);
      return updateMember(registry, id, changes);
    });
    setOutput('kind', difference.kind);
    setOutput('id', difference.member.id);
    setOutput('title', titleOf(difference));
    setOutput('website', difference.member.website);
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    setOutput('problem', error.message);
  }
}

function run([command, before, after]: string[]) {
  if (command === 'apply') return apply();
  if (!before || !after)
    throw new Error('Use apply, carry <before> <after> or reply <before> <after>');

  const difference = findDifference(readMembers(before), readMembers(after));
  // `carry` repeats the change between two copies of the member file on this one, and prints its title.
  if (command === 'carry') console.log(titleOf(save((registry) => reapply(registry, difference))));
  // `reply` prints what to tell the person whose request made the change.
  else if (command === 'reply') console.log(reply(readFileSync(README, 'utf8'), difference));
  else throw new Error(`Unknown command: ${command}`);
}

// Only when run directly, not when the tests import this file.
if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv.slice(2));
