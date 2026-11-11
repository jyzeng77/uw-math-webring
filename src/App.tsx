import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { members, statusLabels, type Status } from './lib/members';
import EmbedBuilder from './components/EmbedBuilder';
const RingScene = lazy(() => import('./components/RingScene'));

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p>3D is unavailable in this browser. Use the directory above.</p>
      : this.props.children;
  }
}

export default function App() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [scene, setScene] = useState(false);
  const [selected, setSelected] = useState(members[0]?.id ?? '');
  const [view, setView] = useState(0);
  const member = members.find(person => person.id === selected);
  const filtered = members.filter(person =>
    (filter === 'all' || person.status === filter) &&
    [person.name, person.program, person.graduationYear, person.website, ...person.tags]
      .join(' ').toLowerCase().includes(query.toLowerCase())
  );

  return <main>
    <h1>Waterloo Math Webring</h1>
    <p>Personal websites from Waterloo’s math students and alumni.</p>
    <p className="note">Prototype: all profiles are fictional and link to example.com. Registration is not open yet.</p>

    <section aria-label="Member directory">
      <div className="directory-tools">
        <input aria-label="Search members" placeholder="Search names, programs, years, or websites" value={query} onChange={event => setQuery(event.target.value)} type="search" />
        <select aria-label="Filter by status" value={filter} onChange={event => setFilter(event.target.value as Status | 'all')}>
          <option value="all">All members</option>
          {(Object.keys(statusLabels) as Status[]).map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </div>
      <p className="note" role="status">{filtered.length} sample {filtered.length === 1 ? 'profile' : 'profiles'}</p>
      <div className="table-scroll" role="region" aria-label="Members" tabIndex={0}>
        <table>
          <caption className="sr-only">Sample Waterloo Math Webring members</caption>
          <thead><tr><th scope="col">Name</th><th scope="col">Program</th><th scope="col">Status</th><th scope="col">Year</th><th scope="col">Website</th></tr></thead>
          <tbody>{filtered.map(person => <tr key={person.id}>
            <th scope="row">{person.name}</th><td>{person.program}</td><td>{statusLabels[person.status]}</td><td>{person.graduationYear ?? '—'}</td>
            <td><a href={person.website} target="_blank" rel="noopener noreferrer">{new URL(person.website).host}{new URL(person.website).hash}</a></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!filtered.length && <p>No matching members. <button onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button></p>}
    </section>

    <details><summary>Website embed</summary><EmbedBuilder members={members} /></details>
    <details onToggle={event => setScene(event.currentTarget.open)}>
      <summary>3D prototype</summary>
      {scene && <>
        <p>Drag to rotate and scroll to zoom. Visual placement is separate from navigation order.</p>
        <div className="scene-tools">
          <label htmlFor="scene-member">Member </label>
          <select id="scene-member" value={selected} onChange={event => setSelected(event.target.value)}>
            {members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>{' '}<button onClick={() => setView(view + 1)}>Reset view</button>
        </div>
        <div className="scene-area"><SceneBoundary><Suspense fallback={<p>Loading 3D…</p>}><RingScene members={members} selected={selected} onSelect={setSelected} view={view} /></Suspense></SceneBoundary></div>
        {member && <p>{member.name} · {statusLabels[member.status]} · <a href={member.website} target="_blank" rel="noopener noreferrer">Sample website</a></p>}
      </>}
    </details>
    <footer>Independent student project. Not affiliated with the University of Waterloo.</footer>
  </main>;
}
