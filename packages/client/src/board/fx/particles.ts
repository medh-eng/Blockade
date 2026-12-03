import { Sprite, Texture } from "pixi.js";
import type { Container } from "pixi.js";
import { motion } from "../motion.ts";
import { fxArt } from "../../theme/tokens.ts";

type Particle = { sprite: Sprite; lifetime: number; elapsed: number; dx: number; dy: number };

export class Particles {
  private readonly live: Particle[] = [];
  private readonly pool: Particle[] = [];

  private readonly layer: Container;

  constructor(layer: Container) {
    this.layer = layer;
  }

  get running() {
    return this.live.length > 0;
  }

  burst(x: number, y: number, color: number, count: number, lifetime: number, spread: number) {
    for (let i = 0; i < count && this.live.length < motion.maxParticles; i++) {
      const particle = this.pool.pop() ?? this.create();
      const angle = (2 * Math.PI * (i + Math.random())) / count;
      const distance = spread * (0.55 + Math.random() * 0.45);
      const { sprite } = particle;
      sprite.position.set(x, y);
      sprite.tint = color;
      sprite.alpha = 1;
      sprite.rotation = angle;
      sprite.visible = true;
      particle.lifetime = lifetime;
      particle.elapsed = 0;
      particle.dx = Math.cos(angle) * distance;
      particle.dy = Math.sin(angle) * distance;
      this.live.push(particle);
    }
  }

  tick(ms: number) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const particle = this.live[i];
      const { sprite, lifetime } = particle;
      const elapsed = Math.min(ms, lifetime - particle.elapsed);
      particle.elapsed += elapsed;
      sprite.x += (particle.dx * elapsed) / lifetime;
      sprite.y += (particle.dy * elapsed) / lifetime;
      sprite.alpha = 1 - particle.elapsed / lifetime;
      if (particle.elapsed >= lifetime) {
        sprite.visible = false;
        this.pool.push(particle);
        this.live[i] = this.live[this.live.length - 1];
        this.live.pop();
      }
    }
  }

  clear() {
    for (const particle of this.live) {
      particle.sprite.visible = false;
      this.pool.push(particle);
    }
    this.live.length = 0;
  }

  private create(): Particle {
    const sprite = new Sprite(Texture.WHITE);
    sprite.anchor.set(0.5);
    sprite.width = fxArt.chipWidth;
    sprite.height = fxArt.chipHeight;
    this.layer.addChild(sprite);
    return { sprite, lifetime: 0, elapsed: 0, dx: 0, dy: 0 };
  }
}
