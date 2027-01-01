import type { CSSProperties } from 'react';
import { siteName, type Member } from '../lib/members.ts';
import SiteLink from './SiteLink.tsx';

/** Whoever is picked on the ring, with a link to their site. */
export default function SelectedMember({ member }: { member: Member }) {
  // styles.css makes names with long words smaller, so they fit.
  const longestWord = Math.max(...member.name.split(/[\s-]/).map((word) => word.length));
  return (
    <p className="picked">
      <b style={{ '--letters': longestWord } as CSSProperties}>{member.name}</b>
      <span>{member.graduationYear}</span>
      <SiteLink key={member.id} href={member.website} address={siteName(member)} />
    </p>
  );
}
