import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { members, statusLabels, statusColors, type Status } from './lib/members';
import EmbedBuilder from './components/EmbedBuilder';
const RingScene = lazy(()=>import('./components/RingScene'));
class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() { return this.state.failed ? <p className="scene-message">The 3D view couldn’t load. All profiles are available in the directory below.</p> : this.props.children; }
}
export default function App() {
  const [selected,setSelected]=useState(members[0]?.id ?? '');
  const [scene,setScene]=useState(()=>window.matchMedia('(min-width: 760px) and (prefers-reduced-motion: no-preference)').matches);
  const [view,setView]=useState(0);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState<Status|'all'>('all');
  const member=members.find(person=>person.id===selected);
  const filtered=members.filter(person=>(filter==='all'||person.status===filter) && [person.name,person.program,...person.tags].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <>
    <a className="skip" href="#directory">Skip to member directory</a>
    <header><a className="brand" href="#"><span className="brand-mark">∞</span><span>UW MATH<br/><b>WEBRING</b></span></a><nav aria-label="Main navigation"><a href="#explore">Explore</a><a href="#directory">Directory</a><a href="#embed" className="nav-cta">Get the embed ↗</a></nav></header>
    <main>
      <section className="hero section-pad"><div className="hero-top"><span className="eyebrow"><i className="live-dot"/> A STUDENT-BUILT CONNECTION</span><span className="edition">WATERLOO, ON · PROTOTYPE 0.1</span></div>
        <h1>Different paths.<br/>One <em>continuous</em> ring.</h1>
        <div className="hero-bottom"><p>A little corner of the internet for Waterloo’s math community. Follow a link. Meet a person. Find something unexpected.</p><a className="text-link" href="#directory">Find your next connection <span>↘</span></a></div>
        <div className="sample-banner"><b>EXPLORATION MODE</b><span>All {members.length} profiles are fictional samples. Website links lead to example.com.</span></div>
      </section>
      <section id="explore" className="explore-section"><div className="section-heading"><div><span className="eyebrow">01 / A SHARED ORBIT</span><h2>Many directions. Still connected.</h2></div><button className="quiet-button" onClick={()=>setScene(!scene)}>{scene ? 'Turn off 3D' : 'Explore in 3D'} {scene ? '−' : '+'}</button></div>
        <div className="explore-grid"><div className="scene-area">{scene ? <SceneBoundary><Suspense fallback={<p className="scene-message">Drawing the ring…</p>}><RingScene members={members} selected={selected} onSelect={setSelected} view={view}/></Suspense></SceneBoundary> : <div className="scene-message"><span className="static-ring">∞</span><h3>Every path leads to someone new.</h3><p>Enable the interactive view to explore the community in three dimensions.</p><button className="button" onClick={()=>setScene(true)}>Enable 3D view ↗</button></div>}
          {scene && <div className="scene-controls"><span>DRAG TO ROTATE · SCROLL TO ZOOM</span><button onClick={()=>setView(view+1)}>Reset view ↺</button></div>}
          <div className="legend">{(Object.keys(statusLabels) as Status[]).map(status=><span key={status}><i style={{background:statusColors[status]}}/>{statusLabels[status]}</span>)}</div>
        </div>
        <aside className="member-spotlight"><span className="eyebrow">IN THE RING</span><label htmlFor="scene-member" className="fine">Select a member</label><select id="scene-member" value={selected} onChange={event=>setSelected(event.target.value)}>{members.map(person=><option value={person.id} key={person.id}>{person.name}</option>)}</select>
          {member && <><div className="avatar" style={{background:statusColors[member.status]}}>{member.name.split(' ').map(word=>word[0]).join('')}</div><span className="status-label">{statusLabels[member.status]} · {member.graduationYear}</span><h3>{member.name}</h3><p className="program">{member.program}</p><p>{member.bio}</p><div className="tags">{member.tags.map(tag=><span key={tag}>{tag}</span>)}</div><a className="button" href={member.website} target="_blank" rel="noopener noreferrer">Open sample website ↗</a></>}
          <p className="fine">Alumni sit above the reference plane, undergraduates below it. Status and year are illustrative and self-reported.</p>
        </aside></div>
      </section>
      <section id="directory" className="directory-section section-pad"><div className="section-heading"><div><span className="eyebrow">02 / PEOPLE, NOT JUST PAGES</span><h2>The directory<span className="count">{members.length.toString().padStart(2,'0')}</span></h2></div><p>Personal websites. Shared curiosity.</p></div>
        <div className="directory-tools"><label className="search"><span aria-hidden="true">⌕</span><input aria-label="Search members, programs, or interests" placeholder="Search names, programs, interests…" value={query} onChange={event=>setQuery(event.target.value)}/></label><div className="filters" aria-label="Filter members">{(['all','undergraduate','graduate','alumni'] as const).map(status=><button aria-pressed={filter===status} onClick={()=>setFilter(status)} key={status}>{status==='all'?'Everyone':statusLabels[status]}</button>)}</div></div>
        <p className="result-count" role="status">{filtered.length} sample {filtered.length===1?'profile':'profiles'}</p>
        <div className="member-grid">{filtered.map((person,index)=><article className="member-card" key={person.id}><div className="card-top"><span className="card-number">{(index+1).toString().padStart(2,'0')} /</span><span className="status-pill"><i style={{background:statusColors[person.status]}}/>{statusLabels[person.status]}</span></div><h3>{person.name}</h3><p className="program">{person.program} · {person.graduationYear}</p><p>{person.bio}</p><div className="card-bottom"><span className="fine">SAMPLE PROFILE</span><a aria-label={`Open ${person.name}’s sample website`} href={person.website} target="_blank" rel="noopener noreferrer">↗</a></div></article>)}</div>
        {!filtered.length && <div className="empty-state"><h3>No matching profiles.</h3><p>Try another name, program, or interest.</p><button className="quiet-button" onClick={()=>{setQuery('');setFilter('all');}}>Clear filters</button></div>}
      </section>
      <EmbedBuilder members={members}/>
    </main>
    <footer><a href="#" className="brand">∞ &nbsp; UW Math Webring</a><p>Independent, student-built, and always a work in progress.<br/>Not affiliated with or endorsed by the University of Waterloo.</p><span>Made to go around. ↻</span></footer>
  </>;
}
