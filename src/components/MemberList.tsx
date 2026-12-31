import { useState } from 'react';
import { byYear } from '../lib/loop.ts';
import { siteName, type Member } from '../lib/members.ts';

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

/** Ways to sort the list. The first is the default. */
const SORTS = [
  { label: 'when they joined', sort: (members: Member[]) => members },
  { label: 'graduation year', sort: byYear },
];

/** The search box and the list of members. Each row links to that person's site. */
export default function MemberList({ members, matches, selected, query, onQueryChange }: Props) {
  const [sorting, setSorting] = useState(SORTS[0]);
  const shown = sorting.sort(members).filter(matches);

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Name, year or website"
        aria-label="Find someone by name, program, graduation year or website"
        autoComplete="off"
        spellCheck={false}
      />
      <div className="sorts" role="group" aria-label="Sort the list">
        <span>Sort by</span>
        {SORTS.map((option) => (
          <button
            key={option.label}
            aria-pressed={option === sorting}
            onClick={() => setSorting(option)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <ol>
        {shown.map((member) => (
          <li key={member.id}>
            <a href={member.website} aria-current={member === selected}>
              <i>{member.graduationYear}</i>
              <span className="name">{member.name}</span>
              <span className="site">{siteName(member)}</span>
            </a>
          </li>
        ))}
      </ol>
      <p role="status">{shown.length === 0 && 'Nobody by that name. Yet.'}</p>
    </>
  );
}
