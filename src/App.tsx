import { useMemo, useState } from 'react';
import Join from './components/Join';
import Ring from './components/Ring';
import { arrange, inRing, mod } from './lib/loop';
import { registry } from './lib/members';
import { matcher } from './lib/search';

const loop = arrange(inRing(registry.members));
const { ring } = loop, n = ring.length;

const join = <>
  <Join />
  <p className="soft note">A student project, not affiliated with the University of Waterloo.</p>
</>;

export default function App() {
  const [goal, setGoal] = useState(0);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => ring.map(matcher(query)), [query]);

  if (!n) return <main>
    <section>
      <h1>Waterloo Math Ring</h1>
      <p className="soft tagline">A webring for UWaterloo's Faculty of Math</p>
      <p className="nobody">No one is in the ring yet.</p>
      {join}
    </section>
  </main>;

  const at = mod(goal, n), member = ring[at], firstName = member.sample ? member.name : member.name.split(' ')[0];
  const step = (by: 1 | -1) => setGoal(goal + by);
  const pick = (index: number) => {
    const ahead = mod(index - at, n);
    setGoal(goal + (ahead > n / 2 ? ahead - n : ahead));
  };

  return <main>
    <section className="figure">
      <h1>Waterloo Math Ring</h1>
      <p className="soft tagline">A webring for UWaterloo's Faculty of Math</p>
      <Ring loop={loop} goal={goal} matches={matches} onPick={pick} />
      <div className="stepper">
        <button onClick={() => step(-1)} aria-label="Previous member">−1</button>
        <p className="member" aria-live="polite">{member.name}<span className="soft">{member.program}, {member.graduationYear}</span></p>
        <button onClick={() => step(1)} aria-label="Next member">+1</button>
      </div>
      <a className="visit" href={member.website}>Visit {firstName}’s site</a>
    </section>

    <section className="people">
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find someone" aria-label="Find someone by name, program or graduation year" autoComplete="off" spellCheck={false} />
      <ol>
        {ring.map((person, i) => matches[i] && <li key={person.id}>
          <a href={person.website} aria-current={i === at}>
            <span className="soft">{i}</span><span className="name">{person.name}</span><span className="soft">{person.graduationYear}</span>
          </a>
        </li>)}
      </ol>
      {!matches.some(Boolean) && <p className="empty" role="status"><span aria-hidden="true">∅</span><span className="hidden">No one matches</span></p>}
      {ring.some(person => person.sample) && <p className="soft note">The placeholders will leave once more people join.</p>}
      {join}
    </section>
  </main>;
}
