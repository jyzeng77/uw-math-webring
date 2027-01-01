/**
 * Which way the names around the ring are written. Names on the left are turned
 * around so none are upside down, but a name that moves past the top or bottom keeps
 * its direction until it's well clear. By then it's no longer magnified, and it fades
 * out and back in instead of switching in plain sight. Because of this, a name resting
 * near the top or bottom never changes its mind.
 */
export interface Label {
  /** Turned around, for the left side. */
  flipped: boolean;
  /** How visible it is, from 0 to 1. Less than 1 only while changing direction. */
  shown: number;
}

/** How far past the top or bottom a name goes before it turns around, in radians. */
const HOLD = Math.sin(0.5);
/** Time to fade out, and then to fade back in. */
const FADE_MS = 150;

/** Labels for names that have just appeared at these angles, clockwise from the top. */
export const createLabels = (angles: number[]): Label[] =>
  angles.map((angle) => ({ flipped: Math.sin(angle) < 0, shown: 1 }));

/** Moves every label on by `elapsed` milliseconds. Returns whether any are still changing. */
export function updateLabels(labels: Label[], angles: number[], elapsed: number): boolean {
  let changing = false;
  labels.forEach((label, i) => {
    const side = Math.sin(angles[i]);
    const isWrong = label.flipped ? side > HOLD : side < -HOLD;
    const step = elapsed / FADE_MS;
    if (isWrong) {
      label.shown -= step;
      if (label.shown <= 0) {
        label.flipped = !label.flipped;
        label.shown = Math.min(1, -label.shown);
      }
    } else if (label.shown < 1) {
      label.shown = Math.min(1, label.shown + step);
    }
    changing ||= label.shown < 1;
  });
  return changing;
}
