// Follow-up 319 (C02v): how the promotion viewer reads one finger at rest. The
// viewer pages in JavaScript from raw touch events rather than in a native
// scroll view, because a native horizontal scroll view takes every drag, the
// downward one included, and the swipe down could never close the viewer.

export type ViewerDrag = "page" | "close";

const slop = 12;
const closeDistance = 120;
const closeSpeed = 1;
const flingSpeed = 0.5;

/** What a drag is once it has moved past the slop, or null while unclear. */
export function dragKind(dx: number, dy: number): ViewerDrag | null {
  if (Math.abs(dx) > slop && Math.abs(dx) > Math.abs(dy)) return "page";
  if (dy > slop && dy > Math.abs(dx) * 2) return "close";
  return null;
}

type Settle = { count: number; dx: number; index: number; vx: number; width: number };

/** The page a sideways drag lands on: one step at most, never past the ends. */
export function settlePage({ count, dx, index, vx, width }: Settle): number {
  const flung = Math.abs(vx) > flingSpeed ? -Math.sign(vx) : 0;
  const dragged = Math.abs(dx) > width / 3 ? -Math.sign(dx) : 0;
  const next = index + (flung === 0 ? dragged : flung);
  return Math.max(0, Math.min(count - 1, next));
}

/** A downward drag closes past 120 pt or when thrown. */
export function shouldClose(dy: number, vy: number): boolean {
  return dy > closeDistance || vy > closeSpeed;
}

/** How long a finger may rest before its last speed no longer counts as a throw. */
const restMs = 80;

/** A release's speed: 0 once the finger rested before lifting. */
export function releaseSpeed(speed: number, idleMs: number): number {
  return idleMs > restMs ? 0 : speed;
}
