/**
 * Fills the shape of a tie with LaTeX, hanging from the top of its canvas.
 * Everything is in fractions of the tie's length, with zero at the middle of its top edge.
 */

/** Below zero, the bottom swings to the right. */
const TILT_DEGREES = -14;
/** How far the middle of the top edge is from the canvas's left. The bottom needs the rest of the room. */
const TOP_FROM_LEFT = 0.1;
const FONT_SIZE = 1 / 31;
const STRIPE_GAP = 0.17;
const STRIPE_SLOPE = 0.7;

const KNOT = [
  [-0.09, -0.05],
  [0.09, -0.05],
  [0.056, 0.12],
  [-0.056, 0.12],
];
const BLADE = [
  [-0.058, 0.135],
  [0.058, 0.135],
  [0.185, 0.83],
  [0, 0.99],
  [-0.185, 0.83],
];

const TEXT = [
  String.raw`\begin{proof} Let $\varepsilon>0$ be given.`,
  String.raw`\sum_{n=1}^{\infty}\frac{1}{n^2}=\frac{\pi^2}{6}`,
  String.raw`\therefore e^{i\pi}+1=0`,
  String.raw`\int_a^b f'(x)\,dx=f(b)-f(a)`,
  String.raw`\binom{n}{k}=\binom{n-1}{k-1}+\binom{n-1}{k}`,
  String.raw`\forall x\in\mathbb{R}\;\exists\,\delta`,
  String.raw`\lim_{n\to\infty}\left(1+\frac{1}{n}\right)^n=e`,
  String.raw`A\vec{x}=\lambda\vec{x} \det(A-\lambda I)=0`,
  String.raw`p\mid a^p-a \varphi(mn)=\varphi(m)\varphi(n)`,
  String.raw`|G|=[G:H]\,|H| \text{WLOG assume }x\le y`,
  String.raw`\text{Trivial.} \qed \end{proof} `,
].join(' ');

/** The canvas's size, font and colours come from .tie in styles.css. */
export function drawTie(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.clientWidth;
  const length = canvas.clientHeight;
  const ratio = devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = length * ratio;

  const style = getComputedStyle(canvas);
  const colour = (name: string) => style.getPropertyValue(name).trim();
  const fontSize = length * FONT_SIZE;
  ctx.font = `${fontSize}px ${style.fontFamily}`;
  ctx.textBaseline = 'top';
  const characterWidth = ctx.measureText('M').width;
  const lineHeight = fontSize * 1.08;

  // The cloth: a plain knot, and a blade with diagonal stripes that each have a thin line beside them.
  const knot = outline(KNOT, length);
  const blade = outline(BLADE, length);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.translate(length * TOP_FROM_LEFT, 0);
  ctx.rotate((TILT_DEGREES * Math.PI) / 180);
  const cloth = new Path2D();
  cloth.addPath(knot);
  cloth.addPath(blade);
  ctx.fillStyle = colour('--tie-knot');
  ctx.fill(knot);
  ctx.save();
  ctx.clip(blade);
  ctx.fillStyle = colour('--tie');
  ctx.fillRect(-width, 0, width * 2, length);
  ctx.transform(1, -STRIPE_SLOPE, 0, 1, 0, 0);
  for (let y = 0; y < 2; y += STRIPE_GAP) {
    ctx.fillStyle = colour('--tie-stripe');
    ctx.fillRect(-width, y * length, width * 2, STRIPE_GAP * 0.24 * length);
    ctx.fillStyle = colour('--tie-line');
    ctx.fillRect(-width, (y + STRIPE_GAP * 0.31) * length, width * 2, STRIPE_GAP * 0.05 * length);
  }
  ctx.restore();

  // The LaTeX, which only shows where there's cloth, so it looks printed on.
  ctx.clip(cloth);
  ctx.fillStyle = colour('--tie-text');
  let used = 0;
  for (let y = -lineHeight; y < length; y += lineHeight) {
    for (let x = -width / 2; x < width / 2; x += characterWidth) {
      ctx.fillText(TEXT[used++ % TEXT.length], x, y);
    }
  }
}

function outline(points: number[][], length: number) {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x * length, y * length);
  path.closePath();
  return path;
}
