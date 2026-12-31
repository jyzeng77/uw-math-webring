import { SITE_NAME } from '../site.ts';
import JoinLink from './JoinLink.tsx';

/** The site's name and what it is, the same whether or not anyone is in the ring. */
export default function Header() {
  return (
    <header>
      <h1>{SITE_NAME}</h1>
      <p>
        The websites of people who study, or once studied, in the Faculty of Mathematics at the
        University of Waterloo. Keep going and you’ll end up back where you started.{' '}
        <JoinLink>Join the ring</JoinLink>.
      </p>
    </header>
  );
}
