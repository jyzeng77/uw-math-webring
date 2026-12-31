import { SITE_NAME } from '../site.ts';

/** The site's name and what it is, the same whether or not anyone is in the ring. */
export default function Header() {
  return (
    <header>
      <h1>{SITE_NAME}</h1>
      <p>Personal websites by University of Waterloo math students and alumni.</p>
    </header>
  );
}
