import type { Member } from '../lib/members.ts';

interface Props {
  /** Everyone in the ring, in ring order. */
  ring: Member[];
  /** Whether each member matches the search, in the same order as `ring`. */
  matches: boolean[];
  /** Index in `ring` of whoever is selected on the loop. */
  selected: number;
  query: string;
  onQueryChange(query: string): void;
}

/** The search box and the list of members. Each name links to that person's site. */
export default function MemberList({ ring, matches, selected, query, onQueryChange }: Props) {
  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Find someone"
        aria-label="Find someone by name, program or graduation year"
        autoComplete="off"
        spellCheck={false}
      />
      <ol>
        {ring.map(
          (member, index) =>
            matches[index] && (
              <li key={member.id}>
                <a href={member.website} aria-current={index === selected}>
                  <span className="soft">{index}</span>
                  <span className="name">{member.name}</span>
                  <span className="soft">{member.graduationYear}</span>
                </a>
              </li>
            ),
        )}
      </ol>
      {!matches.some(Boolean) && (
        <p className="empty" role="status">
          <span aria-hidden="true">∅</span>
          <span className="hidden">No one matches</span>
        </p>
      )}
    </>
  );
}
