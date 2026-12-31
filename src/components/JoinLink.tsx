import { HOW_TO_JOIN_URL } from '../site.ts';

/** Links to the joining steps in the README. */
export default function JoinLink() {
  return (
    <p className="join">
      <a href={HOW_TO_JOIN_URL}>How to join</a>
    </p>
  );
}
