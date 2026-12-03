import type { Graphics } from "pixi.js";

const backOvershoot = 1.2;
export const motion = {
  stepMs: 180,
  jumpMs: 240,
  dropMs: 220,
  invalidMs: 260,
  snapMs: 70,
  keyWallMs: 600,
  shimmerMs: 900,
  phantomPipMs: 300,
  phantomExpireMs: 450,
  gateMs: 350,
  turnMs: 150,
  winMs: 1600,
  winSpeed: 0.35,
  resultMs: 300,
  dustMs: 180,
  maxParticles: 150,
  pawnSquash: 0.9,
  dropOvershoot: 0.06,
  dropSettleAt: 0.65,
  dropScale: 1.08,
  reducedFactor: 0.3,
  easeOutBack: (t: number) => 1 + (backOvershoot + 1) * (t - 1) ** 3 + backOvershoot * (t - 1) ** 2,
  easeOutCubic: (t: number) => 1 - (1 - t) ** 3,
};

type Easing = (progress: number) => number;

export class Tweens {
  private readonly active = new Map<Graphics, (elapsed: number) => boolean>();
  get running() {
    return this.active.size > 0;
  }

  start(
    object: Graphics,
    to: { x: number; y: number; scale: number; alpha: number },
    duration: number,
    ease: Easing,
    render?: (progress: number) => void,
    finished?: () => void,
  ) {
    const from = { x: object.x, y: object.y, scale: object.scale.x, alpha: object.alpha };
    let elapsed = 0;
    this.active.set(object, (delta) => {
      elapsed += delta;
      const progress = Math.min(1, elapsed / duration);
      const eased = ease(progress);
      object.position.set(from.x + (to.x - from.x) * eased, from.y + (to.y - from.y) * eased);
      object.scale.set(from.scale + (to.scale - from.scale) * eased);
      object.alpha = from.alpha + (to.alpha - from.alpha) * progress;
      render?.(progress);
      if (progress === 1) finished?.();
      return progress === 1;
    });
  }

  cancel(object: Graphics) {
    this.active.delete(object);
  }

  tick(elapsed: number) {
    for (const [object, advance] of this.active) {
      if (advance(elapsed)) this.cancel(object);
    }
  }
}

/** CSS pulse period for the match clock once a live time is available. */
export function clockPulsePeriod(seconds: number) {
  if (seconds < 10) return 500;
  if (seconds < 20) return 1000;
  return null;
}
