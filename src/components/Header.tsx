import { SITE_NAME, TAGLINE } from '../site.ts';

/** The site's name and byline, the same whether or not anyone is in the ring. */
export default function Header() {
  return (
    <>
      <h1>{SITE_NAME}</h1>
      <p className="soft tagline">{TAGLINE}</p>
    </>
  );
}
