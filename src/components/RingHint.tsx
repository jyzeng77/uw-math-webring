/**
 * A few words in the middle of the ring, saying what to do with it. styles.css shows the
 * ones for a mouse or for touch. Screen readers skip it, since the list has everyone.
 */
export default function RingHint({ hidden }: { hidden: boolean }) {
  return (
    <p className={hidden ? 'hint used' : 'hint'} aria-hidden="true">
      <span className="for-touch">
        <svg viewBox="0 0 20 20" width="13" height="13">
          <path d="M16.5 6.5A7.5 7.5 0 1 0 17.5 11M17 2.5v4.3h-4.3" />
        </svg>{' '}
        spin me
      </span>
      <span className="for-mouse">hover over me</span>
    </p>
  );
}
