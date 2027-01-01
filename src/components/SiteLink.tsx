import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';

/** Longest address that fits on one line. Almost every website in the CS ring is shorter. */
const LONGEST_SITE = 24;
/** A finger that stays for this long is holding the link, not tapping it. In milliseconds. */
const HOLD_MS = 350;
/** The whole address stays for a moment after the finger lifts. In milliseconds. */
const LINGER_MS = 1800;

/**
 * A link that only shows the domain, cut off if it's long. Pointing at it, or holding
 * it with a finger, shows the whole address. Needs a `key`, so it starts over for
 * each person.
 */
export default function SiteLink({ href, address }: { href: string; address: string }) {
  const [domain] = address.split('/');
  const text = domain.length > LONGEST_SITE ? `${domain.slice(0, LONGEST_SITE - 1)}…` : domain;
  const style = { '--letters': text.length } as CSSProperties;

  const [shown, setShown] = useState(false);
  const timer = useRef(0);
  const touching = useRef(false);
  /** The finger held the link, so lifting it shouldn't open the site. */
  const held = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (text === address) {
    return (
      <a href={href} style={style}>
        {text}
      </a>
    );
  }

  function press(event: PointerEvent) {
    clearTimeout(timer.current);
    held.current = false;
    touching.current = event.pointerType !== 'mouse';
    if (!touching.current) return;
    timer.current = window.setTimeout(() => {
      held.current = true;
      setShown(true);
    }, HOLD_MS);
  }

  function release() {
    clearTimeout(timer.current);
    if (!held.current) return setShown(false);
    timer.current = window.setTimeout(() => {
      held.current = false;
      setShown(false);
    }, LINGER_MS);
  }

  return (
    <>
      <a
        className="shortened"
        href={href}
        style={style}
        aria-label={address}
        draggable={false}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={(event) => {
          if (held.current) event.preventDefault();
          held.current = false;
        }}
        onContextMenu={(event) => {
          if (touching.current) event.preventDefault();
        }}
      >
        {text}
      </a>
      <span className={shown ? 'address shown' : 'address'} aria-hidden="true">
        {address}
      </span>
    </>
  );
}
