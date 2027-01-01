import { useState } from 'react';
import { byYear, numberYears } from '../lib/loop.ts';
import { siteName, type Member } from '../lib/members.ts';
import Goose from './Goose.tsx';

interface Props {
  /** Everyone in the ring, in the order they joined. */
  members: Member[];
  /** Whether someone matches the search. */
  matches(member: Member): boolean;
  /** Whoever is picked on the ring. */
  selected: Member;
  query: string;
  onQueryChange(query: string): void;
}

/** The circle colours in styles.css, in the order the ring uses them. */
const CIRCLES = ['var(--wine)', 'var(--pink)', 'var(--mustard)'];

/** The search box, the sort switch and the list of members. Each row links to that person's site. */
export default function MemberList({ members, matches, selected, query, onQueryChange }: Props) {
  const [sortedByYear, setSortedByYear] = useState(false);
  const [reversed, setReversed] = useState(false);
  /** Whose whole address shows in a box, because their row cuts it off. */
  const [expanded, setExpanded] = useState<string>();
  const shown = (sortedByYear ? byYear(members) : members).filter(matches);
  if (reversed) shown.reverse();
  const years = numberYears(members);
  const longestSite = members
    .map(siteName)
    .reduce((longest, site) => (site.length > longest.length ? site : longest), '');

  function expand(row: HTMLElement, id: string) {
    const site = row.querySelector('.site')!;
    if (site.scrollWidth > site.clientWidth) setExpanded(id);
  }

  return (
    <>
      <div className="controls">
        <div className="search-spot">
          <Goose upset={shown.length === 0} />
          <label className="search">
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search"
              aria-label="Find someone by name, program, graduation year or website"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <div className="switch" role="group" aria-label="Sort the list">
          <button
            className="direction"
            aria-pressed={reversed}
            aria-label="Reverse the order"
            title="Reverse the order"
            onClick={() => setReversed(!reversed)}
          >
            <SortIcon />
          </button>
          <button
            aria-pressed={!sortedByYear}
            aria-label="By when they joined"
            title="Sort by when they joined"
            onClick={() => setSortedByYear(false)}
          >
            Joined
          </button>
          <button
            aria-pressed={sortedByYear}
            aria-label="By graduation year"
            title="Sort by graduation year"
            onClick={() => setSortedByYear(true)}
          >
            Year
          </button>
        </div>
      </div>
      <ol>
        {shown.map((member, i) => {
          const year = member.graduationYear;
          const startsYear = sortedByYear && year !== shown[i - 1]?.graduationYear;
          return (
            <li key={member.id} className={startsYear ? 'starts-year' : undefined}>
              <a
                href={member.website}
                aria-current={member === selected}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') expand(event.currentTarget, member.id);
                }}
                onPointerLeave={() => setExpanded(undefined)}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) {
                    expand(event.currentTarget, member.id);
                  }
                }}
                onBlur={() => setExpanded(undefined)}
              >
                <span
                  className="circle"
                  style={{ borderColor: CIRCLES[years.get(year)! % CIRCLES.length] }}
                />
                <span className="name">{member.name}</span>
                <span className="year">{(startsYear || !sortedByYear) && year}</span>
                <span className="site">{siteName(member)}</span>
                {expanded === member.id && (
                  <span className="address" aria-hidden="true">
                    {siteName(member)}
                  </span>
                )}
              </a>
            </li>
          );
        })}
        {/* Keeps the columns in place while a search hides some of the rows */}
        <li className="widest" aria-hidden="true">
          <span className="site">{longestSite}</span>
        </li>
      </ol>
      <p role="status">{shown.length === 0 && 'Nobody by that name. Yet.'}</p>
    </>
  );
}

/** An arrow beside lines that get shorter. It's flipped when the order is reversed. */
function SortIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M4.5 3v13M1.5 13l3 3.5 3-3.5M10.5 4.5H19M10.5 10H16.5M10.5 15.5H14" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <circle cx="8.2" cy="8.2" r="5.7" />
      <path d="M12.5 12.5 18 18" />
    </svg>
  );
}
