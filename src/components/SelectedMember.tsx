import { Fragment, type CSSProperties } from 'react';
import { siteName, type Member } from '../lib/members.ts';

/** Tells styles.css how many letters have to fit on a line, so it can make long ones smaller. */
const letters = (count: number) => ({ '--letters': count }) as CSSProperties;

/** Whoever is picked on the ring, with a link to their site. */
export default function SelectedMember({ member }: { member: Member }) {
  const longestWord = Math.max(...member.name.split(/[\s-]/).map((word) => word.length));
  // Only the domain, since there isn't much room. The rest shows when pointing at it.
  const address = siteName(member);
  const [site] = address.split('/');
  return (
    <p className="picked">
      <b style={letters(longestWord)}>{member.name}</b>
      <span>{member.graduationYear}</span>
      <a href={member.website} style={letters(site.length)}>
        {/* An address that still doesn't fit continues on the next line from a dot or hyphen. */}
        {site.split(/(?=[.-])/).map((part, i) => (
          <Fragment key={i}>
            {i > 0 && <wbr />}
            {part}
          </Fragment>
        ))}
      </a>
      {address !== site && (
        <span className="address" aria-hidden="true">
          {address}
        </span>
      )}
    </p>
  );
}
