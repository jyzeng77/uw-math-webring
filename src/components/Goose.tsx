import { useEffect, useRef, useState } from 'react';

type Mood = 'stand' | 'walk' | 'peck' | 'honk';

/** Pixels per second. */
const SPEED = 28;
const GOOSE_WIDTH = 62;
const HONK_MS = 900;

/**
 * A goose in a pink tie that walks along the top of whatever it's in. It honks
 * when clicked, and when `upset`. It's only decoration, so screen readers and
 * the keyboard skip it.
 */
export default function Goose({ upset }: { upset: boolean }) {
  const perchRef = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState<Mood>('stand');
  const [walk, setWalk] = useState({ to: 40, seconds: 0, facing: 1 });
  /** Counts up to start the next thing the goose does. */
  const [turn, setTurn] = useState(0);

  /** Where the goose is now, even halfway through a walk. */
  function position() {
    const perch = perchRef.current!;
    return (
      perch.firstElementChild!.getBoundingClientRect().left - perch.getBoundingClientRect().left
    );
  }

  function honk() {
    setWalk(({ facing }) => ({ to: position(), seconds: 0, facing }));
    setMood('honk');
    setTurn((n) => n + 1);
  }

  useEffect(() => {
    if (upset) honk();
  }, [upset]);

  // Waits for the goose to finish, then picks what it does next.
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = { stand: 1500, walk: walk.seconds * 1000, peck: 900, honk: HONK_MS }[mood];
    const timer = setTimeout(() => {
      if (calm) return setMood('stand');
      const from = position();
      const room = perchRef.current!.clientWidth - GOOSE_WIDTH;
      if (mood === 'walk') {
        setMood(Math.random() < 0.5 ? 'stand' : 'peck');
      } else {
        const to = Math.random() * Math.max(0, room);
        const distance = Math.abs(to - from);
        setWalk({ to, seconds: distance / SPEED, facing: to < from ? -1 : 1 });
        setMood('walk');
      }
      setTurn((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [turn]);

  return (
    <div ref={perchRef} className="perch" aria-hidden="true">
      <div
        className={`goose ${mood}`}
        style={{ translate: `${walk.to}px`, transitionDuration: `${walk.seconds}s` }}
        onClick={honk}
      >
        <GooseDrawing facing={walk.facing} />
        <i style={walk.facing > 0 ? { left: '100%' } : { right: '100%' }}>honk</i>
      </div>
    </div>
  );
}

function GooseDrawing({ facing }: { facing: number }) {
  return (
    <svg viewBox="0 0 62 58" style={{ transform: `scaleX(${facing})` }}>
      <g className="leg">
        <path
          d="M27 42v12.5l5 1.5h-6.5"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
      <g className="leg other">
        <path
          d="M33 42v12.5l5 1.5h-6.5"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
      <g className="body">
        <path
          d="M2 27C10 26 16 23 25 23c11 0 21 3 21 11 0 8-8 12-17 12C17 46 9 39 2 27Z"
          fill="#a58069"
        />
        <path
          d="M12 38c5 5 11 8 17 8 9 0 17-4 17-12 0-3-1-5-3-6 1 8-8 12-16 12-6 0-11-1-15-2Z"
          fill="var(--field)"
        />
        <path d="M2 27c3-.4 6-1 9-1.800L14 31 8 35Z" fill="var(--ink)" />
        <path d="M15 29c7-3 16-2 21 2-6 6-15 7-21-2Z" fill="#7d5b55" />
        <path d="M19 31c5 2 10 2 14 0" fill="none" stroke="#a58069" strokeWidth="1.300" />
      </g>
      <g className="neck">
        <path
          d="M37 28C42 22 40 16 41 10c.7-5 4-8 8-8 4 0 6 2.500 6.500 5L61 9.500 55 11.200C53 13 50 13 48.500 14c-1.500 6-.5 12-2.500 20-4 1-8-2-9-6Z"
          fill="var(--ink)"
        />
        <path
          d="M45 5.500c2.500 1 3.500 4 3 8-2.500.3-4.200-1-4.500-3 0-2 .5-4 1.500-5Z"
          fill="var(--field)"
        />
        <circle cx="51.500" cy="6" r=".9" fill="var(--field)" />
        <path d="M39.500 23.500 47.300 24l-.3 3-8-.5Z" fill="var(--wine)" />
        <path
          d="m44.500 26 4-.2L52 41l-3 4.500L45.500 42Z"
          fill="var(--pink)"
          stroke="var(--wine)"
          strokeWidth=".9"
        />
        <path
          d="m45.200 32 4.600-2.600M45.500 38l5.500-3.300"
          stroke="var(--wine)"
          strokeWidth="1.200"
        />
      </g>
    </svg>
  );
}
