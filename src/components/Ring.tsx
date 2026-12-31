import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createRingView, type RingState, type RingView } from './ringView.ts';
import { createTieView } from './tieView.ts';

interface Props extends RingState {
  /** Someone to move the magnifier to. A new object moves it, even to the same person. */
  goal: { index: number } | null;
  /** Goes in the middle of the ring. */
  children: ReactNode;
}

/**
 * The ring, with the tie behind it. React only owns the elements and passes changes
 * along: ringView.ts handles movement and pointers, drawRing.ts draws the ring, and
 * tieView.ts draws the tie.
 */
export default function Ring({ goal, children, ...state }: Props) {
  const areaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tieRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<RingView>(null);

  // Set up once, before the page is painted, so the ring appears along with everything else.
  // Later props reach the view through the effects below, which run after this one.
  useLayoutEffect(() => {
    const area = areaRef.current!;
    const canvas = canvasRef.current!;
    const tie = createTieView(area, tieRef.current!, canvas);
    const view = createRingView(area, canvas, state, () => tie?.draw());
    viewRef.current = view;

    const observer = new ResizeObserver(() => tie?.resize());
    observer.observe(area);
    return () => {
      observer.disconnect();
      viewRef.current = null;
      view?.destroy();
    };
  }, []);

  useEffect(() => viewRef.current?.update(state));

  useEffect(() => {
    if (goal) viewRef.current?.goTo(goal.index);
  }, [goal]);

  return (
    <div ref={areaRef} className="ring">
      <canvas ref={tieRef} className="tie" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="circles"
        role="img"
        aria-label="A ring made of a circle for each member, with their names around it, in order of graduation year. Everyone is also in the list on this page."
      />
      {children}
    </div>
  );
}
