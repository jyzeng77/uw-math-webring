import { useEffect, useRef } from 'react';
import { createRingView, type RingState, type RingView } from './ringView.ts';

/**
 * The pink loop. React only owns the <canvas> element and passes changes along:
 * ringView.ts handles movement and pointers, and drawRing.ts does the drawing.
 */
export default function Ring(props: RingState) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<RingView>(null);

  // Set up once. Later props reach the view through the effects below, which run after this one.
  useEffect(() => {
    const view = createRingView(canvasRef.current!, props);
    viewRef.current = view;
    return () => {
      viewRef.current = null;
      view?.destroy();
    };
  }, []);

  useEffect(() => viewRef.current?.update(props));

  // Choosing someone turns the loop back to face them after a drag.
  useEffect(() => viewRef.current?.faceFront(), [props.goal]);

  return (
    <canvas
      ref={canvasRef}
      className="ring"
      role="img"
      aria-label="A pink loop crossing a horizontal line marked today. Alumni are above the line, students below, placed by graduation year."
    />
  );
}
