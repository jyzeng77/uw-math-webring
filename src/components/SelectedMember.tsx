import type { Member } from '../lib/members.ts';

interface Props {
  member: Member;
  /** Moves the selection one place along the ring. */
  onStep(by: 1 | -1): void;
}

/** Whoever is selected on the loop, with buttons to step to their neighbours and a link to their site. */
export default function SelectedMember({ member, onStep }: Props) {
  // "Placeholder X" isn't a first and last name, so placeholders are named in full.
  const shortName = member.sample ? member.name : member.name.split(' ')[0];

  return (
    <>
      <div className="stepper">
        <button onClick={() => onStep(-1)} aria-label="Previous member">
          −1
        </button>
        <p className="member" aria-live="polite">
          {member.name}
          <span className="soft">
            {member.program}, {member.graduationYear}
          </span>
        </p>
        <button onClick={() => onStep(1)} aria-label="Next member">
          +1
        </button>
      </div>
      <a className="visit" href={member.website}>
        Visit {shortName}’s site
      </a>
    </>
  );
}
