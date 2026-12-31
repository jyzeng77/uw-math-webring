import { useMemo, useState } from 'react';
import Footer from './components/Footer.tsx';
import Header from './components/Header.tsx';
import MemberList from './components/MemberList.tsx';
import Ring from './components/Ring.tsx';
import SelectedMember from './components/SelectedMember.tsx';
import { arrange, inRing, mod, shortestSteps } from './lib/loop.ts';
import { registry } from './lib/members.ts';
import { matcher } from './lib/search.ts';

// The member file is built into the page, so the loop only needs working out once.
const loop = arrange(inRing(registry.members));
const { ring } = loop;

/** The homepage. */
export default function App() {
  return ring.length ? <RingPage /> : <EmptyPage />;
}

/** Shown when there is no one to put on the loop. */
function EmptyPage() {
  return (
    <main>
      <section>
        <Header />
        <p className="nobody">No one is in the ring yet.</p>
        <Footer />
      </section>
    </main>
  );
}

function RingPage() {
  // Counted in steps from member 0 and never wrapped, so the marker keeps going
  // the same way past the end of the ring instead of running back to the start.
  const [goal, setGoal] = useState(0);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => ring.map(matcher(query)), [query]);
  const selected = mod(goal, ring.length);

  return (
    <main>
      <section className="figure">
        <Header />
        <Ring
          loop={loop}
          goal={goal}
          matches={matches}
          onPick={(index) => setGoal(goal + shortestSteps(selected, index, ring.length))}
        />
        <SelectedMember member={ring[selected]} onStep={(by) => setGoal(goal + by)} />
      </section>

      <section className="people">
        <MemberList
          ring={ring}
          matches={matches}
          selected={selected}
          query={query}
          onQueryChange={setQuery}
        />
        {ring.some((member) => member.sample) && (
          <p className="soft note">The placeholders will leave once more people join.</p>
        )}
        <Footer />
      </section>
    </main>
  );
}
