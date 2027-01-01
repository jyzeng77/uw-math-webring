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
        <a href={`/prev/${id}`}>←</a>
        <a href="/">
          <img src="/logo-light.svg" alt={SITE_NAME} width="32" />
        </a>
        <a href={`/next/${id}`}>→</a>
      </nav>
    </main>
  );
}
