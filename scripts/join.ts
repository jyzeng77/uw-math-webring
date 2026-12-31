import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { terms, validateRegistry, type Member, type Registry, type Term } from '../src/lib/members.ts';

/**
 * Turns approved join requests into members. Run by .github/workflows/join.yml.
 * Issue text can be written by anyone, so treat all of it as untrusted.
 */

/** Something the applicant can fix. The message is posted on their issue, so never quote their text in it. */
export class JoinError extends Error {}

export type Application = Omit<Member, 'id' | 'sample' | 'active'>;

const oneLine = (text: string) => text.replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim();

/** Reads the issue GitHub makes from the join form: a "### Label" line, then the answer. */
export function readApplication(body: string): Application {
  const answers = new Map<string, string>();
  for (const section of body.replace(/\r\n?/g, '\n').split(/^### /m).slice(1)) {
    const end = section.indexOf('\n');
    const label = section.slice(0, end < 0 ? undefined : end).trim();
    const answer = end < 0 ? '' : oneLine(section.slice(end));
    if (!answers.has(label)) answers.set(label, answer === '_No response_' ? '' : answer);
  }
  const text = (label: string) => {
    const answer = answers.get(label);
    if (!answer) throw new JoinError(`The "${label}" answer is missing.`);
    if (answer.length > 80) throw new JoinError(`The "${label}" answer is longer than 80 characters.`);
    return answer;
  };

  const name = text('Name'), program = text('Math program');
  const website = readWebsite(answers.get('Website') ?? '');
  const year = text('Graduation year');
  if (!/^(19[5-9]\d|20\d\d)$/.test(year)) throw new JoinError('The graduation year needs to be a four-digit year, such as 2028.');
  const term = text('Graduation term').toLowerCase() as Term;
  if (!terms.includes(term)) throw new JoinError('The graduation term needs to be Winter, Spring or Fall.');
  return { name, website, program, graduationYear: +year, graduationTerm: term };
}

function readWebsite(answer: string) {
  const problem = new JoinError('The website needs to be a full address that starts with https://, such as https://example.com.');
  if (!/^https:\/\//i.test(answer) || /\s/.test(answer) || answer.length > 200 || !URL.canParse(answer)) throw problem;
  const url = new URL(answer);
  if (url.username || url.password || url.port || !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(url.hostname)) throw problem;
  url.hash = '';
  return url.href;
}

const domain = (website: string) => new URL(website).hostname.replace(/^www\./, '');
const sameSite = (website: string) => domain(website) + new URL(website).pathname.replace(/\/+$/, '') + new URL(website).search;

/** The domain without www. If someone has it already, as on a shared host, the path is added. */
export function chooseId({ members }: Registry, website: string) {
  const id = domain(website), path = new URL(website).pathname.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const free = [id, path && `${id}-${path}`].find(option => option && !members.some(member => member.id === option));
  if (!free) throw new JoinError('Another member already uses this domain, so a maintainer needs to choose the ID by hand.');
  return free;
}

/** Adds someone to the end of the list. An ID that was already chosen is kept if it's still free. */
export function addMember(registry: Registry, application: Application, chosen?: string): Registry {
  if (registry.members.some(member => sameSite(member.website) === sameSite(application.website))) {
    throw new JoinError('This website is already on the member list, including anyone who has left. A maintainer needs to update it by hand.');
  }
  const id = chosen && !registry.members.some(member => member.id === chosen) ? chosen : chooseId(registry, application.website);
  const { name, website, program, graduationYear, graduationTerm } = application;
  const member: Member = { id, name, website, program, graduationYear, graduationTerm, sample: false, active: true };
  return validateRegistry({ members: [...registry.members, member] });
}

/** One member per line, so changes are easy to review. */
export const format = ({ members }: Registry) => members.length
  ? `{\n  "members": [\n${members.map(member => `    ${JSON.stringify(member)}`).join(',\n')}\n  ]\n}\n`
  : '{\n  "members": []\n}\n';

/** The welcome reply. The links come from the README, so there is one copy to update. */
export function reply(readme: string, id: string) {
  const block = readme.match(/^( *)```html\n([\s\S]*?)^ *```/m);
  if (!block || !block[2].includes('your-id')) throw new Error('No links to copy in the README');
  const links = block[2].replace(new RegExp(`^${block[1]}`, 'gm'), '').replaceAll('your-id', id);
  return `You're in the Waterloo Math Ring! Your ID is \`${id}\`.\n\nAdd these links to your website. They'll start working in a few minutes, once the site has updated.\n\n\`\`\`html\n${links}\`\`\`\n\nStyle them however you like.\n`;
}

const at = (path: string) => new URL(`../${path}`, import.meta.url);
const load = (path: string | URL) => JSON.parse(readFileSync(path, 'utf8')) as Registry;

function run([command, argument]: string[]) {
  const output = (key: string, value: string) => appendFileSync(process.env.GITHUB_OUTPUT!, `${key}=${value}\n`);
  const file = at('src/data/members.json');
  if (command === 'add') {
    // The event holds the request as it was when it was approved. Later edits don't count.
    const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, 'utf8'));
    try {
      const updated = addMember(load(file), readApplication(issue.body ?? ''));
      writeFileSync(file, format(updated));
      output('id', updated.members.at(-1)!.id);
      output('website', updated.members.at(-1)!.website);
    } catch (error) {
      if (!(error instanceof JoinError)) throw error;
      output('problem', error.message);
    }
  } else if (command === 'carry') {
    // Moves the new member from another copy of the file onto this one.
    const { id, ...application } = load(argument).members.at(-1)!;
    const updated = addMember(load(file), application, id);
    writeFileSync(file, format(updated));
    console.log(updated.members.at(-1)!.id);
  } else if (command === 'reply') {
    console.log(reply(readFileSync(at('README.md'), 'utf8'), argument));
  } else throw new Error('Use add, carry <file> or reply <id>');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv.slice(2));
