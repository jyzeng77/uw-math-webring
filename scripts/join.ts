import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  terms,
  validateRegistry,
  type Member,
  type Registry,
  type Term,
} from '../src/lib/members.ts';

/**
 * Turns approved join requests into members. Run by .github/workflows/join.yml.
 * Issue text can be written by anyone, so treat all of it as untrusted.
 *
 * The workflow runs this directly with Node, without installing anything, so it
 * can only use Node's own modules and files that do the same.
 */

/** Something the applicant can fix. The message is posted on their issue, so never quote their text in it. */
export class JoinError extends Error {}

/** What the applicant tells us about themselves. The rest of their member record is filled in here. */
export type Application = Omit<Member, 'id' | 'sample' | 'active'>;

const MAX_ANSWER_LENGTH = 80;
const MAX_WEBSITE_LENGTH = 200;
/** A public domain name, so not an IP address or a name like "localhost". */
const DOMAIN_NAME = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/;

/* Reading the request */

/** Checks the answers in a join request. The labels must match .github/ISSUE_TEMPLATE/join.yml. */
export function readApplication(body: string): Application {
  const answers = readAnswers(body);
  const required = (label: string) => {
    const answer = answers.get(label);
    if (!answer) throw new JoinError(`The "${label}" answer is missing.`);
    if (answer.length > MAX_ANSWER_LENGTH) {
      throw new JoinError(`The "${label}" answer is longer than ${MAX_ANSWER_LENGTH} characters.`);
    }
    return answer;
  };

  return {
    name: required('Name'),
    program: required('Math program'),
    website: readWebsite(answers.get('Website') ?? ''),
    graduationYear: readYear(required('Graduation year')),
    graduationTerm: readTerm(required('Graduation term')),
  };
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
  const problem = new JoinError(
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
    throw new JoinError('The graduation year needs to be a four-digit year, such as 2028.');
  }
  return Number(answer);
}

function readTerm(answer: string) {
  const term = answer.toLowerCase() as Term;
  if (!terms.includes(term)) {
    throw new JoinError('The graduation term needs to be Winter, Spring or Fall.');
  }
  return term;
}

/* Adding the member */

function domainOf(website: string) {
  return new URL(website).hostname.replace(/^www\./, '');
}

/** The part of an address that tells sites apart, ignoring "www." and any slash at the end. */
function siteKey(website: string) {
  const { pathname, search } = new URL(website);
  return domainOf(website) + pathname.replace(/\/+$/, '') + search;
}

/** The domain without www. If someone has it already, as on a shared host, the path is added. */
export function chooseId({ members }: Registry, website: string) {
  const domain = domainOf(website);
  const path = new URL(website).pathname
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const options = path ? [domain, `${domain}-${path}`] : [domain];

  const free = options.find((option) => !members.some((member) => member.id === option));
  if (!free) {
    throw new JoinError(
      'Another member already uses this domain, so a maintainer needs to choose the ID by hand.',
    );
  }
  return free;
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
    throw new JoinError(
      'This website is already on the member list, including anyone who has left. A maintainer needs to update it by hand.',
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

/** Writes the member file with one member per line, so changes are easy to review. */
export function format({ members }: Registry) {
  if (!members.length) return '{\n  "members": []\n}\n';
  const lines = members.map((member) => `    ${JSON.stringify(member)}`);
  return `{\n  "members": [\n${lines.join(',\n')}\n  ]\n}\n`;
}

/* Replying */

/** The welcome reply. The links come from the README, so there is one copy to update. */
export function reply(readme: string, id: string) {
  // The first HTML code block, which is indented because it's inside a list.
  const [, indent, block] = readme.match(/^( *)```html\n([\s\S]*?)^ *```/m) ?? [];
  if (!block?.includes('your-id')) throw new Error('No links to copy in the README');
  const links = block.replace(new RegExp(`^${indent}`, 'gm'), '').replaceAll('your-id', id);

  return `You're in the Waterloo Math Ring! Your ID is \`${id}\`.

Add these links to your website. They'll start working in a few minutes, once the site has updated.

\`\`\`html
${links}\`\`\`

Style them however you like.
`;
}

/* Commands */

const MEMBER_FILE = new URL('../src/data/members.json', import.meta.url);
const README = new URL('../README.md', import.meta.url);

function readMembers(path: string | URL) {
  return JSON.parse(readFileSync(path, 'utf8')) as Registry;
}

/** Adds someone to the member file and returns their new record. */
function saveMember(application: Application, chosenId?: string) {
  const updated = addMember(readMembers(MEMBER_FILE), application, chosenId);
  writeFileSync(MEMBER_FILE, format(updated));
  return updated.members.at(-1)!;
}

/** Passes a value to later steps of the workflow. */
function setOutput(key: string, value: string) {
  appendFileSync(process.env.GITHUB_OUTPUT!, `${key}=${value}\n`);
}

/** `add`: adds the person whose request was just approved, or outputs a problem for them to fix. */
function add() {
  // The event holds the request as it was when it was approved. Later edits don't count.
  const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, 'utf8'));
  try {
    const { id, website } = saveMember(readApplication(issue.body ?? ''));
    setOutput('id', id);
    setOutput('website', website);
  } catch (error) {
    if (!(error instanceof JoinError)) throw error;
    setOutput('problem', error.message);
  }
}

/** `carry <file>`: moves the newest member from another copy of the member file onto this one, and prints their ID. */
function carry(path: string) {
  const { id, ...application } = readMembers(path).members.at(-1)!;
  console.log(saveMember(application, id).id);
}

function run([command, argument]: string[]) {
  if (command === 'add') add();
  else if (command === 'carry' && argument) carry(argument);
  else if (command === 'reply' && argument) {
    console.log(reply(readFileSync(README, 'utf8'), argument));
  } else throw new Error('Use add, carry <file> or reply <id>');
}

// Only when run directly, not when the tests import this file.
if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv.slice(2));
