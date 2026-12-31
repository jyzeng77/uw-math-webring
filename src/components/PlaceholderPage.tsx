import type { Placeholder } from '../data/placeholders.ts';
import { SITE_NAME } from '../site.ts';
import JoinLink from './JoinLink.tsx';

/** A placeholder member's own page, with the same three links every member adds to their site. */
export default function PlaceholderPage({ id, name, opening }: Placeholder) {
  return (
    <main className="placeholder">
      <title>{`${name} · ${SITE_NAME}`}</title>
      <h1>{opening}</h1>
      <p>
        This page is a placeholder. If you study math at Waterloo, or used to, join the ring and put
        your own website here instead.
      </p>
      <p>
        <JoinLink>How to join</JoinLink>
      </p>
      <nav aria-label={SITE_NAME}>
        <a href={`/prev/${id}`}>previous</a>, <a href="/">math ring</a>,{' '}
        <a href={`/next/${id}`}>next</a>
      </nav>
    </main>
  );
}
