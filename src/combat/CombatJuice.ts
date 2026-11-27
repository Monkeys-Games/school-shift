import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import type { CombatFx } from '@/combat/CombatFx';
import { COLORS } from '@/config/constants';
import {
  heroHurtHitStopMs,
  hitImpact,
  sparkAngles,
  type AngleRange,
  type HitImpact,
  type HitReport,
  type JuiceOptions,
  type ShakeSpec,
} from '@/core/combatJuice';
import { chalkText, INK } from '@/ui/text';

export interface JuiceHost {
  hitStop(ms: number): void;
  shake(spec: ShakeSpec): void;
  options(): JuiceOptions;
}

export interface PlayerHitFeedback extends HitReport {
  x: number;
  y: number;
  radius: number;
  damage: number;
  from?: Phaser.Math.Vector2;
}

const NUMBER = BALANCE.combatJuice.damageNumber;
const NUMBER_DEPTH = 50;
const NUMBER_GAP_ABOVE_TARGET = 5;
const NUMBER_POP_MS = 110;
const SPARK_DEPTH = 10;
const SPARK_SPEED = { min: 50, max: 130 };
const SPARK_LIFESPAN = { min: 140, max: 300 };
const SPARK_SCALE = 1.5;

export class CombatJuice {
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private sprayAngles: AngleRange = { minDegrees: 0, maxDegrees: 360 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly host: JuiceHost,
    private readonly fx: CombatFx,
  ) {
    this.sparks = scene.add
      .particles(0, 0, 'pixel', {
        emitting: false,
        speed: SPARK_SPEED,
        lifespan: SPARK_LIFESPAN,
        angle: { onEmit: () => Phaser.Math.FloatBetween(this.sprayAngles.minDegrees, this.sprayAngles.maxDegrees) },
        scale: { start: SPARK_SCALE, end: 0 },
        alpha: { start: 1, end: 0.2 },
      })
      .setDepth(SPARK_DEPTH);
  }

  playerHit(hit: PlayerHitFeedback): void {
    const impact = hitImpact(hit, this.host.options());
    this.burst(hit, impact);
    this.damageNumber(hit, impact);
    this.host.hitStop(impact.hitStopMs);
    if (impact.shake) this.host.shake(impact.shake);
  }

  heroHurt(): void {
    this.host.hitStop(heroHurtHitStopMs(this.host.options()));
  }

  private burst(hit: PlayerHitFeedback, impact: HitImpact): void {
    const from = hit.from ?? hit;
    this.sprayAngles = sparkAngles(from.x, from.y, hit.x, hit.y);
    this.sparks.setParticleTint(hit.crit ? COLORS.dourado : COLORS.giz);
    this.sparks.explode(impact.sparks, hit.x, hit.y);
    this.fx.impact(hit.x, hit.y, Math.atan2(hit.y - from.y, hit.x - from.x), hit.crit ? COLORS.dourado : undefined);
  }

  private damageNumber(hit: PlayerHitFeedback, impact: HitImpact): void {
    const x = hit.x + Phaser.Math.Between(-NUMBER.jitterPixels, NUMBER.jitterPixels);
    const y = hit.y - hit.radius - NUMBER_GAP_ABOVE_TARGET;
    const label = hit.crit ? `${hit.damage}!` : String(hit.damage);
    const color = hit.crit ? INK.dourado : INK.giz;
    const text = chalkText(this.scene, x, y, label, { size: impact.numberSize, color, align: 'center' })
      .setOrigin(0.5)
      .setDepth(NUMBER_DEPTH)
      .setScale(NUMBER.popScale);
    this.scene.tweens.add({ targets: text, scale: 1, duration: NUMBER_POP_MS, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: text,
      y: y - NUMBER.risePixels,
      alpha: 0,
      delay: NUMBER_POP_MS,
      duration: NUMBER.durationMs - NUMBER_POP_MS,
      ease: 'Quad.easeIn',
      onComplete: () => text.destroy(),
    });
  }
}
