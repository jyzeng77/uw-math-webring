import type { Placeholder } from '../data/placeholders.ts';
import { SITE_NAME } from '../site.ts';
import JoinLink from './JoinLink.tsx';

/** A placeholder member's own page, with the same widget every member adds to their site. */
export default function PlaceholderPage({ id, name, opening }: Placeholder) {
  return (
    <main className="placeholder">
      <title>{`${name} · ${SITE_NAME}`}</title>
      <h1>{opening}</h1>
      <p>
        This page is a placeholder. If you study math at Waterloo, or used to, join the ring and put
        your own website here instead.
      </p>
      <JoinLink>Join the ring</JoinLink>
      <nav aria-label={SITE_NAME}>
        <a href={`/prev/${id}`} aria-label="Previous site">
          ←
        </a>{' '}
        <a href="/" aria-label={SITE_NAME}>
          <svg width="40" viewBox="0 0 64 64" style={{ verticalAlign: 'middle' }}>
            <path
              fill="currentColor"
              d="M32 1a31 31 0 1 0 0 62 31 31 0 0 0 0-62m0 5a26 26 0 1 1 0 52 26 26 0 0 1 0-52"
            />
            <path fill="#ea8397" d="M27 11h10l-2 9h-6zm2 11h6l6 25-9 8-9-8z" />
          </svg>
        </a>{' '}
        <a href={`/next/${id}`} aria-label="Next site">
          →
        </a>
      </nav>
    </main>
  );
}
