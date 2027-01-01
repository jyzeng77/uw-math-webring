import { useMemo, useState } from 'react';
import Footer from './components/Footer.tsx';
import Header from './components/Header.tsx';
import JoinLink from './components/JoinLink.tsx';
import MemberList from './components/MemberList.tsx';
import Ring from './components/Ring.tsx';
import RingHint from './components/RingHint.tsx';
import SelectedMember from './components/SelectedMember.tsx';
import Tie from './components/Tie.tsx';
import { byYear, inRing } from './lib/loop.ts';
import { registry } from './lib/members.ts';
import { matcher } from './lib/search.ts';

// The member file is built into the page, so these only need working out once.
const joined = inRing(registry.members);
const ring = byYear(joined);

/** The homepage. */
export default function App() {
  return joined.length ? <RingPage /> : <EmptyPage />;
}

/** Shown when there is no one to put on the ring. */
function EmptyPage() {
  return (
    <main>
      <Header />
      <JoinLink>Join the ring</JoinLink>
      <section className="people">
        <p>No one is in the ring yet.</p>
        <Footer />
      </section>
    </main>
  );
}

function RingPage() {
  const [selected, setSelected] = useState(() => ring.indexOf(joined[0]));
  const [goal, setGoal] = useState<{ index: number } | null>(null);
  /** The hint goes away once someone has used the ring or searched. */
  const [used, setUsed] = useState(false);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => matcher(query), [query]);
  const ringMatches = useMemo(() => ring.map(matches), [matches]);

  function pick(index: number, byItself: boolean) {
    setSelected(index);
    if (!byItself) setUsed(true);
  }

  /** Searching also moves the ring to the first person found. */
  function search(text: string) {
    setQuery(text);
    setUsed(true);
    const found = text.trim() ? joined.find(matcher(text)) : undefined;
    if (!found) return;
    const index = ring.indexOf(found);
    setSelected(index);
    setGoal({ index });
  }

  return (
    <main>
      <Tie />
      <Header />
      <JoinLink>Join the ring</JoinLink>
      <Ring ring={ring} matches={ringMatches} selected={selected} goal={goal} onPick={pick}>
        <SelectedMember member={ring[selected]} />
        <RingHint hidden={used} />
      </Ring>
      <section className="people">
        <MemberList
          members={joined}
          matches={matches}
          selected={ring[selected]}
          query={query}
          onQueryChange={search}
        />
        <Footer />
      </section>
    </main>
  );
}
