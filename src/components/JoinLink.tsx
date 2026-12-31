import type { ReactNode } from 'react';
import { HOW_TO_JOIN_URL } from '../site.ts';

/** Links to the joining steps in the README. */
export default function JoinLink({ children }: { children: ReactNode }) {
  return <a href={HOW_TO_JOIN_URL}>{children}</a>;
}
