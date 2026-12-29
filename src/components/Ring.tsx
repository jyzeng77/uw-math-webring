import { useEffect, useRef } from 'react';
import { angleAt, heightAt, lastGraduated, mod, TAU, yearHeight, type Loop } from '../lib/loop';

interface Props {
  loop: Loop;
  /** Where the marker is heading, counted in steps. It may run past the ends. */
  goal: number;
  /** Points that do not match the search are faded. */
  matches: boolean[];
  onPick(index: number): void;
}

const PINK = '#f03ca8', REST = 0.35, RADIUS = 2.5, TILT = 0.13, SEGMENTS = 420;

/** The pink loop, drawn on a plain 2D canvas with a small hand-written projection. */
export default function Ring(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const redraw = useRef(() => {});
  const faceFront = useRef(() => {});

  useEffect(() => {
    const canvas = canvasRef.current!, g = canvas.getContext('2d');
    if (!g) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');
    let W = 0, H = 0, marker = latest.current.goal, turn = REST, turnGoal = REST;
    let frame = 0, before = 0, visible = true;
    let points: number[][] = [];
    let drag: { x: number; turn: number; moved: boolean } | null = null;

    function draw() {
      if (!g || !W) return;
      const { loop, matches } = latest.current, n = loop.ring.length;
      if (!n) return;
      const page = getComputedStyle(document.body), ink = page.color, paper = page.backgroundColor, face = page.fontFamily;
      const grey = getComputedStyle(canvas).color;
      const top = Math.max(...loop.turns), bottom = Math.min(...loop.turns), left = 46;
      const unit = (H - 44) / (top - bottom + 0.75);
      const kx = Math.min((W - left - 34) / 5.3, unit), ky = Math.min(unit, kx * 1.25);
      const cx = left + (W - left) / 2 - 6, today = 22 + (top + 0.37) * ky;
      const spin = angleAt(loop, marker) + turn;
      const project = (angle: number) => {
        const z = RADIUS * Math.cos(angle - spin), s = 1 + z * 0.035;
        return [cx + RADIUS * Math.sin(angle - spin) * kx * s, today - (heightAt(loop, angle) - z * TILT) * ky, z, s];
      };
      const dot = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = ink; g.fill(); };

      g.clearRect(0, 0, W, H);
      g.font = `400 14px ${face}`; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillStyle = grey; g.strokeStyle = ink; g.lineWidth = 1;
      const graduated = lastGraduated(new Date()), years = loop.ring.map(m => m.graduationYear);
      const oldest = Math.min(...years), newest = Math.max(...years), labels = [today];
      g.fillText('today', 0, today + 1);
      for (const year of [oldest, newest, Math.round((oldest + graduated) / 2)]) {
        const y = today - yearHeight(year, graduated) * ky;
        if (labels.some(other => Math.abs(other - y) < 17)) continue;
        labels.push(y);
        g.fillText(String(year), 0, y + 1);
        g.beginPath(); g.moveTo(38, y); g.lineTo(43, y); g.stroke();
      }

      // Everything is painted back to front, so nearer strands cross over farther ones.
      const layers: [number, () => void][] = [[0, () => {
        g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.moveTo(48, today); g.lineTo(W, today); g.stroke();
      }]];
      const thick = Math.max(6, Math.min(11, W * 0.017));
      const line = Array.from({ length: SEGMENTS + 1 }, (_, i) => project(i / SEGMENTS * TAU));
      for (let i = 0; i < SEGMENTS; i++) {
        const a = line[i], b = line[i + 1];
        const stroke = (color: string, width: number, cap: CanvasLineCap) => {
          g.strokeStyle = color; g.lineWidth = width * a[3]; g.lineCap = cap;
          g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        };
        layers.push([(a[2] + b[2]) / 2, () => { stroke(paper, thick + 6, 'butt'); stroke(PINK, thick, 'round'); }]);
      }
      const size = n > 40 ? thick * 0.42 : Math.max(5.5, thick * 0.72);
      points = loop.angles.map(project);
      points.forEach(([x, y, z, s], i) => layers.push([z + 0.35, () => {
        g.globalAlpha = matches[i] ? 1 : 0.18; dot(x, y, size * s); g.globalAlpha = 1;
      }]));
      const [mx, my, mz] = project(angleAt(loop, marker));
      layers.push([mz + 0.6, () => {
        dot(mx, my, 16);
        g.fillStyle = paper; g.font = `500 18px ${face}`; g.textAlign = 'center';
        g.fillText(String(mod(Math.round(marker), n)), mx, my + 1);
      }]);
      layers.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
    }

    function tick(now: number) {
      frame = 0;
      const ease = still.matches ? 1 : 1 - Math.exp(-Math.min(50, now - before) / 170);
      before = now;
      const { goal } = latest.current;
      let moving = false;
      if (Math.abs(goal - marker) > 0.003) { marker += (goal - marker) * ease; moving = true; } else marker = goal;
      if (!drag && Math.abs(turnGoal - turn) > 0.003) { turn += (turnGoal - turn) * ease; moving = true; }
      draw();
      if (moving && visible) request();
    }
    function request() { frame ||= requestAnimationFrame(tick); }
    redraw.current = request;
    faceFront.current = () => { turnGoal = REST; request(); };

    const down = (e: PointerEvent) => { drag = { x: e.clientX, turn, moved: false }; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) { turn = turnGoal = drag.turn - dx * 0.009; request(); }
    };
    const up = (e: PointerEvent) => {
      if (drag && !drag.moved) {
        const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
        // Slightly prefer points on the near side of the loop.
        const [nearest] = points
          .map((p, index) => ({ index, far: Math.hypot(p[0] - x, p[1] - y) - p[2] * 2 }))
          .sort((a, b) => a.far - b.far);
        if (nearest && nearest.far < 26) latest.current.onPick(nearest.index);
      }
      drag = null;
    };
    const cancel = () => { drag = null; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    dark.addEventListener('change', request);
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio || 1, 2.5);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * ratio; canvas.height = H * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    resize.observe(canvas);
    const onScreen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
    onScreen.observe(canvas);
    Promise.all([document.fonts.load('500 18px Jost'), document.fonts.load('14px Jost')]).then(request, request);

    return () => {
      redraw.current = faceFront.current = () => {};
      cancelAnimationFrame(frame);
      resize.disconnect(); onScreen.disconnect();
      dark.removeEventListener('change', request);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, []);

  useEffect(() => { latest.current = props; redraw.current(); });
  // Choosing someone turns the loop back to face them after a drag.
  useEffect(() => { faceFront.current(); }, [props.goal]);

  return <canvas ref={canvasRef} className="ring" role="img" aria-label="A pink loop crossing a horizontal line marked today. Alumni are above the line, students below, placed by graduation year." />;
}
