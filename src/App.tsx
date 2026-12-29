import { useMemo, useState } from 'react';
import Ring from './components/Ring';
import { arrange, mod } from './lib/loop';
import { registry } from './lib/members';
import { matcher } from './lib/search';

const loop = arrange(registry.members.filter(member => member.active));
const { ring } = loop, n = ring.length;

export default function App() {
  const [goal, setGoal] = useState(0);
  const [equation, setEquation] = useState(`Keep adding 1. After ${n - 1} comes 0.`);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState('');
  const matches = useMemo(() => ring.map(matcher(query)), [query]);

  if (!n) return <main><section><h1>Waterloo Math Webring</h1><p className="soft">No one is in the ring yet.</p></section></main>;

  const at = mod(goal, n), member = ring[at], firstName = member.name.split(' ')[0];
  const select = (next: number, text: string) => { setGoal(next); setEquation(text); setCopied(''); };
  const step = (by: 1 | -1) => select(goal + by, `${at} ${by > 0 ? '+' : '−'} 1 ≡ ${mod(at + by, n)} (mod ${n})`);
  const pick = (index: number) => {
    const ahead = mod(index - at, n);
    select(goal + (ahead > n / 2 ? ahead - n : ahead), '');
  };

  const origin = window.location.origin;
  const links = `<nav aria-label="Waterloo Math Webring">
  <a href="${origin}/prev/${member.id}">previous</a>,
  <a href="${origin}/">math webring</a>,
  <a href="${origin}/next/${member.id}">next</a>
</nav>`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(links); setCopied('Copied'); }
    catch { setCopied('Select the HTML below to copy it'); }
  };

  return <main>
    <section className="figure">
      <h1>Waterloo Math Webring</h1>
      <p className="soft tagline">Technically a cyclic group.</p>
      <Ring loop={loop} goal={goal} matches={matches} onPick={pick} />
      <div className="stepper">
        <button onClick={() => step(-1)} aria-label="Previous member">−1</button>
        <p className="member" aria-live="polite">{member.name}<span className="soft">{member.program}, {member.graduationYear}</span></p>
        <button onClick={() => step(1)} aria-label="Next member">+1</button>
      </div>
      <p className="soft equation">{equation}</p>
      <a className="visit" href={member.website}>Visit {firstName}’s site</a>
    </section>

    <section className="people">
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find someone" aria-label="Find someone by name, program or graduation year" autoComplete="off" spellCheck={false} />
      <ol>
        {ring.map((person, i) => matches[i] && <li key={person.id}>
          <button onClick={() => pick(i)} aria-current={i === at}>
            <span className="soft">{i}</span><span className="name">{person.name}</span><span className="soft">{person.graduationYear}</span>
          </button>
        </li>)}
      </ol>
      {!matches.some(Boolean) && <p className="empty" role="status"><span aria-hidden="true">∅</span><span className="hidden">No one matches</span></p>}
      {ring.some(person => person.sample) && <p className="soft note">Everyone here is made up.</p>}

      <h2>Join</h2>
      <p><strong>Definition.</strong> A <em>member</em> is anyone who studies or studied math at Waterloo and has a website.</p>
      <p>Members put three links on their site. The links never need changing, even when people join or leave. These are {firstName}’s:</p>
      <p className="embed"><a href={`/prev/${member.id}`}>previous</a>, <a href="/">math webring</a>, <a href={`/next/${member.id}`}>next</a></p>
      <p><button className="copy" onClick={copy}>Copy the HTML</button> <span className="soft" role="status">{copied}</span></p>
      {copied.startsWith('Select') && <pre tabIndex={0}>{links}</pre>}
      <p className="soft note">A student project, not affiliated with the University of Waterloo.</p>
      <p className="qed" aria-hidden="true" />
    </section>
  </main>;
}
