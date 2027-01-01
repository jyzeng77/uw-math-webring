import type { CSSProperties } from 'react';
import { siteName, type Member } from '../lib/members.ts';

/** Longest address that fits on one line. Almost every website in the CS ring is shorter. */
const LONGEST_SITE = 24;

/** Tells styles.css how many letters have to fit on a line, so it can make long ones smaller. */
const letters = (count: number) => ({ '--letters': count }) as CSSProperties;

/** Whoever is picked on the ring, with a link to their site. */
export default function SelectedMember({ member }: { member: Member }) {
  const longestWord = Math.max(...member.name.split(/[\s-]/).map((word) => word.length));
  // Only the domain, cut off if it's long. Pointing at it shows the whole address.
  const address = siteName(member);
  const [domain] = address.split('/');
  const site = domain.length > LONGEST_SITE ? `${domain.slice(0, LONGEST_SITE - 1)}…` : domain;
  return (
    <p className="picked">
      <b style={letters(longestWord)}>{member.name}</b>
      <span>{member.graduationYear}</span>
      <a
        href={member.website}
        style={letters(site.length)}
        aria-label={address === site ? undefined : address}
      >
        {site}
      </a>
      {address !== site && (
        <span className="address" aria-hidden="true">
          {address}
        </span>
      )}
    </p>
  );
}
