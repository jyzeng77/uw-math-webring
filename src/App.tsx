import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { members, statusLabels, type Status, type Member } from './lib/members';
import EmbedBuilder from './components/EmbedBuilder';
import '@fontsource/barlow-condensed/latin-700.css';
const RingScene = lazy(() => import('./components/RingScene'));
const directions = {
  faculty: { name: 'Faculty directory', description: 'Condensed headings · wide directory' },
  seminar: { name: 'Seminar register', description: 'Serif typography · side-by-side roster' },
  index: { name: 'Student index', description: 'Compact type · year-first index' },
};
type Direction = keyof typeof directions;
function readDirection(): Direction {
  const value = new URLSearchParams(window.location.search).get('design');
  return value && Object.hasOwn(directions, value) ? value as Direction : 'faculty';
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>3D is unavailable in this browser. Use the directory above.</p> : this.props.children; }
}
function Website({ member }: { member: Member }) {
  const url = new URL(member.website);
  return <a href={member.website} target="_blank" rel="noopener noreferrer" aria-label={`${member.name}’s sample website`}>{url.host}{url.hash}</a>;
}
export default function App() {
  const direction = readDirection();
  const initial = new URLSearchParams(window.location.search);
  const [query, setQuery] = useState(initial.get('q') ?? '');
  const [filter, setFilter] = useState<Status | 'all'>(() => {
    const value = initial.get('status');
    return value && Object.hasOwn(statusLabels, value) ? value as Status : 'all';
  });
  const [scene, setScene] = useState(false);
  const [selected, setSelected] = useState(members[0]?.id ?? '');
  const [view, setView] = useState(0);
  const member = members.find(person => person.id === selected);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
    if (filter !== 'all') url.searchParams.set('status', filter); else url.searchParams.delete('status');
    window.history.replaceState(null, '', url);
  }, [query, filter]);
  const filtered = members.filter(person =>
    (filter === 'all' || person.status === filter) &&
    [person.name, person.program, person.graduationYear, person.website, ...person.tags]
      .join(' ').toLowerCase().includes(query.toLowerCase())
  );
  const visible = direction === 'index' ? [...filtered].sort((a,b) => (a.graduationYear ?? 0) - (b.graduationYear ?? 0) || a.name.localeCompare(b.name)) : filtered;
  function directionUrl(value: Direction) {
    const params = new URLSearchParams();
    params.set('design', value);
    if (query) params.set('q', query);
    if (filter !== 'all') params.set('status', filter);
    return `/?${params}`;
  }

  return <div className={`study study-${direction}`}>
    <a className="skip" href="#directory">Skip to directory</a>
    <nav className="study-switcher" aria-label="Compare design variations">
      <span className="study-label">Design studies</span>
      <div>{(Object.keys(directions) as Direction[]).map(value => <a key={value} href={directionUrl(value)} aria-current={direction === value ? 'page' : undefined}>{directions[value].name}</a>)}</div>
      <span className="study-description">{directions[direction].description}</span>
    </nav>
    <div className="page-shell">
      <header className="site-header">
        <div className="masthead"><span>Waterloo mathematics community</span><span>Student-run directory</span></div>
        <div className="introduction">
          <h1>{direction === 'seminar' ? <>Waterloo <br/>Math Webring</> : 'Waterloo Math Webring'}</h1>
          <p className="intro-copy">Personal websites from Waterloo’s mathematics community.</p>
          <nav className="site-navigation" aria-label="Page sections"><a href="#directory">Directory</a><a href="#embed-panel">Website embed</a></nav>
          <p className="sample-note">Fictional sample profiles.<br className="sidebar-break"/> Registration is not open yet.</p>
        </div>
      </header>
      <main id="directory" className="directory-main">
        <section aria-labelledby="directory-heading">
          <div className="directory-heading"><h2 id="directory-heading">{direction === 'seminar' ? 'Member register' : 'Member directory'}</h2><span role="status">{visible.length} sample {visible.length === 1 ? 'profile' : 'profiles'}</span></div>
          <div className="directory-tools">
            <div className="search-field"><label htmlFor="member-search">Search the directory</label><input id="member-search" name="q" autoComplete="off" spellCheck={false} placeholder="Name, program, year, website…" value={query} onChange={event => setQuery(event.target.value)} type="search" /></div>
            <div className="status-field"><label htmlFor="member-status">Status</label><select id="member-status" name="status" value={filter} onChange={event => setFilter(event.target.value as Status | 'all')}>
              <option value="all">All members</option>
              {(Object.keys(statusLabels) as Status[]).map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </select></div>
          </div>
          <div className="table-scroll" role="region" aria-label="Members" tabIndex={0}>
            <table>
              <caption className="sr-only">Sample Waterloo Math Webring members</caption>
              <thead><tr>
                {direction === 'index' && <th scope="col" className="year-col">Year</th>}
                <th scope="col">Name</th>
                {direction === 'faculty' && <><th scope="col">Program</th><th scope="col">Status</th></>}
                {direction !== 'index' && <th scope="col" className="year-col">Year</th>}
                <th scope="col" className="website-col">Website</th>
              </tr></thead>
              <tbody>{visible.map(person => <tr key={person.id}>
                {direction === 'index' && <td className="year-col">{person.graduationYear ?? '—'}</td>}
                <th scope="row"><span className="member-name">{person.name}</span>{direction !== 'faculty' && <span className="member-meta">{person.program} <span className="member-status">/ {statusLabels[person.status]}</span></span>}</th>
                {direction === 'faculty' && <><td>{person.program}</td><td>{statusLabels[person.status]}</td></>}
                {direction !== 'index' && <td className="year-col">{person.graduationYear ?? '—'}</td>}
                <td className="website-col"><Website member={person}/></td>
              </tr>)}</tbody>
            </table>
          </div>
          {!visible.length && <p className="empty-state">No matching members. <button onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button></p>}
        </section>
        <div className="supplementary">
          <details id="embed-panel"><summary>Website embed</summary><EmbedBuilder members={members} /></details>
          <details onToggle={event => setScene(event.currentTarget.open)}>
            <summary>3D prototype</summary>
            {scene && <>
              <p>Drag to rotate and scroll to zoom. Visual placement is separate from navigation order.</p>
              <div className="scene-tools"><label htmlFor="scene-member">Member </label><select id="scene-member" value={selected} onChange={event => setSelected(event.target.value)}>{members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select>{' '}<button onClick={() => setView(view + 1)}>Reset view</button></div>
              <div className="scene-area"><SceneBoundary><Suspense fallback={<p>Loading 3D…</p>}><RingScene members={members} selected={selected} onSelect={setSelected} view={view} /></Suspense></SceneBoundary></div>
              {member && <p>{member.name} · {statusLabels[member.status]} · <Website member={member}/></p>}
            </>}
          </details>
        </div>
      </main>
      <footer><span>Independent student project.</span><span>Not affiliated with the University of Waterloo.</span></footer>
    </div>
  </div>;
}
