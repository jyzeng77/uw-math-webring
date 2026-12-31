import { SITE_NAME } from '../site.ts';
import JoinLink from './JoinLink.tsx';

/** The site's name, what it is and how to join, the same whether or not anyone is in the ring. */
export default function Header() {
  return (
    <header>
      <h1>{SITE_NAME}</h1>
      <p>Personal websites by University of Waterloo math students and alumni.</p>
      <JoinLink>Join the ring</JoinLink>
    </header>
  );
}
