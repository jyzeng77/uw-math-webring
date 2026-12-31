import {
  angleAt,
  clamp,
  heightAt,
  lastGraduated,
  mod,
  TAU,
  yearHeight,
  type Loop,
} from '../lib/loop.ts';

/**
 * Draws the loop on a plain 2D canvas with a small hand-written projection.
 *
 * In the scene, the loop wraps around an upright cylinder. Heights come from
 * src/lib/loop.ts, where zero is the "today" line. Everything else is in pixels.
 */

/** One frame of the animation. */
export interface RingFrame {
  width: number;
  height: number;
  loop: Loop;
  matches: boolean[];
  /** Position of the marker, counted in members. Between two members while it moves. */
  marker: number;
  /** How far the loop is turned from having the marker at the front, in radians. */
  turn: number;
}

/** A spot on the loop as it appears on the canvas. */
export interface Point {
  x: number;
  y: number;
  /** Larger is nearer. Zero is level with the "today" line. */
  depth: number;
  /** Nearer things are drawn slightly larger. */
  scale: number;
}

/** Colours and font, taken from styles.css so they are only set in one place. */
export interface Theme {
  ink: string;
  paper: string;
  soft: string;
  pink: string;
  font: string;
}

/** Something to paint, and how near it is. */
interface Layer {
  depth: number;
  paint(): void;
}

/** Radius of the cylinder. */
const RADIUS = 2.5;
/** How much nearer points are lowered, as if seen from slightly above. */
const TILT = 0.13;
/** How much nearer points are enlarged. */
const PERSPECTIVE = 0.035;
/** Straight pieces used to draw the curve. */
const SEGMENTS = 420;

/** Space for the year labels to the left of the loop. */
const LABEL_WIDTH = 46;
/** Labels closer together than this would overlap. */
const LABEL_SPACING = 17;
/** With more members than this, the points shrink to fit. */
const CROWDED = 40;
const MARKER_RADIUS = 16;
/** Gap left on each side of the nearer strand where two cross. */
const CROSSING_GAP = 3;

/** Lifts that keep points above the line they sit on, and the marker above the points. */
const POINT_LIFT = 0.35;
const MARKER_LIFT = 0.6;

/** Reads the colours in use now, which differ between light and dark mode. */
export function readTheme(canvas: HTMLCanvasElement): Theme {
  const page = getComputedStyle(document.body);
  const own = getComputedStyle(canvas);
  return {
    ink: page.color,
    paper: page.backgroundColor,
    font: page.fontFamily,
    soft: own.color,
    pink: own.getPropertyValue('--pink').trim(),
  };
}

/** Draws one frame and returns where each member ended up, in ring order. */
export function drawRing(ctx: CanvasRenderingContext2D, theme: Theme, frame: RingFrame): Point[] {
  const { width, height, loop, matches, marker } = frame;
  const { todayY, unitY, project } = layOut(frame);
  const thickness = clamp(width * 0.017, 6, 11);
  const points = loop.angles.map(project);

  ctx.clearRect(0, 0, width, height);
  drawLabels(ctx, theme, loop, todayY, unitY);

  // Everything is painted back to front, so nearer strands cross over farther ones.
  const layers = [
    todayLine(ctx, theme, todayY, width),
    ...strandLayers(ctx, theme, project, thickness),
    ...pointLayers(ctx, theme, points, matches, thickness),
    markerLayer(
      ctx,
      theme,
      project(angleAt(loop, marker)),
      mod(Math.round(marker), loop.ring.length),
    ),
  ];
  layers.sort((a, b) => a.depth - b.depth).forEach((layer) => layer.paint());

  return points;
}

/** Fits the loop to the canvas. The numbers here are margins and proportions, chosen by eye. */
function layOut({ width, height, loop, marker, turn }: RingFrame) {
  const top = Math.max(...loop.turns);
  const bottom = Math.min(...loop.turns);

  // Pixels per unit, across and up. The loop can be stretched upwards a little, but not squashed.
  const tallest = (height - 44) / (top - bottom + 0.75);
  const unitX = Math.min((width - LABEL_WIDTH - 34) / 5.3, tallest);
  const unitY = Math.min(tallest, unitX * 1.25);

  const centreX = LABEL_WIDTH + (width - LABEL_WIDTH) / 2 - 6;
  const todayY = 22 + (top + 0.37) * unitY;
  const front = angleAt(loop, marker) + turn;

  function project(angle: number): Point {
    const depth = RADIUS * Math.cos(angle - front);
    const scale = 1 + depth * PERSPECTIVE;
    return {
      x: centreX + RADIUS * Math.sin(angle - front) * unitX * scale,
      y: todayY - (heightAt(loop, angle) - depth * TILT) * unitY,
      depth,
      scale,
    };
  }

  return { todayY, unitY, project };
}

/** Labels "today", then the oldest, newest and a middle year wherever there is room. */
function drawLabels(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  loop: Loop,
  todayY: number,
  unitY: number,
) {
  const graduated = lastGraduated(new Date());
  const years = loop.ring.map((member) => member.graduationYear);
  const oldest = Math.min(...years);
  const newest = Math.max(...years);
  const middle = Math.round((oldest + graduated) / 2);

  ctx.font = `400 14px ${theme.font}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.soft;

  ctx.fillText('today', 0, todayY + 1);
  const labelled = [todayY];
  for (const year of [oldest, newest, middle]) {
    const y = todayY - yearHeight(year, graduated) * unitY;
    if (labelled.some((other) => Math.abs(other - y) < LABEL_SPACING)) continue;
    labelled.push(y);
    ctx.fillText(String(year), 0, y + 1);
    drawLine(ctx, theme.ink, 1, 38, y, 43, y);
  }
}

/** The line that splits alumni from students. The loop passes behind and in front of it. */
function todayLine(ctx: CanvasRenderingContext2D, theme: Theme, y: number, width: number): Layer {
  return { depth: 0, paint: () => drawLine(ctx, theme.ink, 1, 48, y, width, y) };
}

/** The pink line, in short pieces so that each can be in front of or behind the others. */
function strandLayers(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  project: (angle: number) => Point,
  thickness: number,
): Layer[] {
  const line = Array.from({ length: SEGMENTS + 1 }, (_, i) => project((i / SEGMENTS) * TAU));
  return line.slice(1).map((to, i) => {
    const from = line[i];
    return {
      depth: (from.depth + to.depth) / 2,
      paint() {
        // A wider piece in the background colour goes first, which leaves a gap at crossings.
        ctx.lineCap = 'butt';
        const gapWidth = (thickness + 2 * CROSSING_GAP) * from.scale;
        drawLine(ctx, theme.paper, gapWidth, from.x, from.y, to.x, to.y);
        ctx.lineCap = 'round';
        drawLine(ctx, theme.pink, thickness * from.scale, from.x, from.y, to.x, to.y);
      },
    };
  });
}

/** A point for each member, faded if they don't match the search. */
function pointLayers(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  points: Point[],
  matches: boolean[],
  thickness: number,
): Layer[] {
  const radius = points.length > CROWDED ? thickness * 0.42 : Math.max(5.5, thickness * 0.72);
  return points.map(({ x, y, depth, scale }, i) => ({
    depth: depth + POINT_LIFT,
    paint() {
      ctx.globalAlpha = matches[i] ? 1 : 0.18;
      drawDot(ctx, theme.ink, x, y, radius * scale);
      ctx.globalAlpha = 1;
    },
  }));
}

/** The larger point that shows who is selected, with their number in it. */
function markerLayer(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  { x, y, depth }: Point,
  index: number,
): Layer {
  return {
    depth: depth + MARKER_LIFT,
    paint() {
      drawDot(ctx, theme.ink, x, y, MARKER_RADIUS);
      ctx.fillStyle = theme.paper;
      ctx.font = `500 18px ${theme.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(index), x, y + 1);
    },
  };
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  color: string,
  lineWidth: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  radius: number,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}
