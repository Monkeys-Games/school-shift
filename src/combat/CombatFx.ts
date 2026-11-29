import { depthForAirborne } from '@/core/depthSort';
import Phaser from 'phaser';
import { COLORS, type Era } from '@/config/constants';
import { resolveAnim } from '@/core/animations';
import {
  explosionAnim,
  explosionScale,
  POOF_ANIM,
  projectileArtScale,
  projectileAnim,
  SMEAR_ACTION,
  SMEAR_PREFIX,
  smearPlacement,
  sparkAnim,
  type ProjectileVisual,
} from '@/core/combatFx';

export interface CombatFxOptions {
  era(): Era;
  reduceFlashes(): boolean;
}

export interface SwingSpec {
  x: number;
  y: number;
  dir: Phaser.Math.Vector2;
  reach: number;
  halfAngleRad: number;
}

const FX_DEPTH = 9;
const RING_DEPTH = 12;
const DEFAULT_EXPLOSION_COLOR = 0xffb04a;
const FALLBACK_SWING_MS = 120;
const FALLBACK_SWING_ALPHA = 0.28;
const FALLBACK_POOF_PIECES = 6;
const FALLBACK_POOF_DISTANCE = 10;
const FALLBACK_POOF_MS = 150;
const FALLBACK_EXPLOSION_ALPHA = 0.45;
const FALLBACK_EXPLOSION_MS = 220;
const RING_START_RADIUS = 6;
const RING_END_SCALE = 4;
const RING_MS = 250;
const SOUND_WAVE_MS = 160;
const EMPTY_TEXTURE = '__DEFAULT';

export class CombatFx {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: CombatFxOptions,
  ) {}

  has(key: string): boolean {
    return this.scene.anims.exists(key);
  }

  poof(x: number, y: number): void {
    if (this.playOnce(POOF_ANIM, x, y)) return;
    for (let i = 0; i < FALLBACK_POOF_PIECES; i++) {
      const angle = (i / FALLBACK_POOF_PIECES) * Math.PI * 2;
      const piece = this.scene.add.image(x, y, 'pixel').setDepth(FX_DEPTH);
      this.scene.tweens.add({
        targets: piece,
        x: x + Math.cos(angle) * FALLBACK_POOF_DISTANCE,
        y: y + Math.sin(angle) * FALLBACK_POOF_DISTANCE,
        alpha: 0,
        duration: FALLBACK_POOF_MS,
        onComplete: () => piece.destroy(),
      });
    }
  }

  perfectSwapRing(x: number, y: number): void {
    if (this.options.reduceFlashes()) return;
    const ring = this.scene.add.circle(x, y, RING_START_RADIUS).setStrokeStyle(2, COLORS.dourado).setDepth(RING_DEPTH);
    this.scene.tweens.add({ targets: ring, scale: RING_END_SCALE, alpha: 0, duration: RING_MS, onComplete: () => ring.destroy() });
  }

  impact(x: number, y: number, angleRad: number, tint?: number): void {
    const sprite = this.playOnce(sparkAnim(this.options.era()), x, y);
    if (!sprite) return;
    sprite.setRotation(angleRad);
    if (tint !== undefined) sprite.setTint(tint);
  }

  swing(spec: SwingSpec, color: number = COLORS.giz): void {
    const resolved = resolveAnim((key) => this.has(key), SMEAR_PREFIX, SMEAR_ACTION, spec.dir.x, spec.dir.y);
    if (!resolved) return this.fallbackSwing(spec, color);
    const place = smearPlacement(spec.x, spec.y, spec.dir.x, spec.dir.y, spec.reach);
    this.playOnce(resolved.key, place.x, place.y)?.setScale(place.scale).setFlipX(resolved.flipX).setDepth(depthForAirborne(place.y));
  }

  soundWave(spec: SwingSpec): void {
    const key = projectileAnim('soundWave', this.options.era());
    if (!this.has(key)) return this.fallbackSwing(spec, COLORS.giz);
    const wave = this.scene.add.sprite(spec.x, spec.y, EMPTY_TEXTURE).setDepth(depthForAirborne(spec.y + spec.dir.y * spec.reach)).setRotation(Math.atan2(spec.dir.y, spec.dir.x));
    wave.play({ key, repeat: -1 });
    this.scene.tweens.add({
      targets: wave,
      x: spec.x + spec.dir.x * spec.reach,
      y: spec.y + spec.dir.y * spec.reach,
      alpha: 0.2,
      duration: SOUND_WAVE_MS,
      onComplete: () => wave.destroy(),
    });
  }

  explosion(x: number, y: number, radius: number, color?: number): void {
    const sprite = this.playOnce(explosionAnim(this.options.era()), x, y);
    if (sprite) {
      sprite.setScale(explosionScale(radius));
      if (color !== undefined) sprite.setTint(color);
      return;
    }
    const flash = this.scene.add.circle(x, y, radius, color ?? DEFAULT_EXPLOSION_COLOR, FALLBACK_EXPLOSION_ALPHA).setDepth(FX_DEPTH);
    this.scene.tweens.add({ targets: flash, alpha: 0, scale: 1.15, duration: FALLBACK_EXPLOSION_MS, onComplete: () => flash.destroy() });
  }

  dressProjectile(shot: Phaser.Physics.Arcade.Sprite, visual: ProjectileVisual, artTint?: number, artScale?: number): boolean {
    const key = projectileAnim(visual, this.options.era());
    if (!this.has(key)) return false;
    const body = shot.body as Phaser.Physics.Arcade.Body;
    const hitboxWidth = shot.displayWidth;
    const hitboxHeight = shot.displayHeight;
    const scale = projectileArtScale(artScale);
    shot.clearTint().setScale(scale).play({ key, repeat: -1 });
    if (artTint !== undefined) shot.setTint(artTint);
    shot.setRotation(Math.atan2(body.velocity.y, body.velocity.x));
    body.setSize(hitboxWidth / scale, hitboxHeight / scale, true);
    return true;
  }

  private playOnce(key: string, x: number, y: number): Phaser.GameObjects.Sprite | null {
    if (!this.has(key)) return null;
    const sprite = this.scene.add.sprite(x, y, EMPTY_TEXTURE).setDepth(FX_DEPTH);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
    sprite.play(key);
    return sprite;
  }

  private fallbackSwing(spec: SwingSpec, color: number): void {
    const angle = Math.atan2(spec.dir.y, spec.dir.x);
    const toDegrees = Phaser.Math.RadToDeg;
    const arc = this.scene.add
      .arc(spec.x, spec.y, spec.reach, toDegrees(angle - spec.halfAngleRad), toDegrees(angle + spec.halfAngleRad), false, color, FALLBACK_SWING_ALPHA)
      .setDepth(FX_DEPTH);
    this.scene.tweens.add({ targets: arc, alpha: 0, duration: FALLBACK_SWING_MS, onComplete: () => arc.destroy() });
  }
}
