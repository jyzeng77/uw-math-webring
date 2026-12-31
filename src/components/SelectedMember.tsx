import { siteName, type Member } from '../lib/members.ts';

/** Whoever is picked on the ring, with a link to their site. */
export default function SelectedMember({ member }: { member: Member }) {
  return (
    <p className="picked">
      <b>{member.name}</b>
      <span>{member.graduationYear}</span>
      <a href={member.website}>{siteName(member)}</a>
    </p>
  );
}
