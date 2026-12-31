import { useLayoutEffect, useRef } from 'react';
import { drawTie } from './drawTie.ts';

/** The pink tie that hangs beside the title. Only decoration, so screen readers skip it. */
export default function Tie() {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    drawTie(canvas);
    const observer = new ResizeObserver(() => drawTie(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={ref} className="tie" aria-hidden="true" />;
}
