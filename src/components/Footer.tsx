import JoinLink from './JoinLink.tsx';

/** How to join, and the note that this isn't an official Waterloo site. */
export default function Footer() {
  return (
    <>
      <JoinLink />
      <p className="soft note">
        A student project, not affiliated with the University of Waterloo.
      </p>
    </>
  );
}
