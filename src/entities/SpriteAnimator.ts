import Phaser from 'phaser';
import { artScaleFor, availableActions, baseActionOrder, LOOPING_ACTIONS, resolveAnim, type AnimAction, type ResolvedAnim } from '@/core/animations';
import { atlasAnimationKeys } from '@/systems/AtlasLoader';

export interface HitboxSpec {
  width: number;
  height: number;
  anchor: 'feet' | 'center';
}

export class SpriteAnimator {
  private prefix = '';
  private art = false;
  private artScale = 1;
  private actions: ReadonlySet<AnimAction> = new Set();
  private oneShotKey: string | null = null;
  private lastFrameWidth = -1;
  private lastFrameHeight = -1;
  private lastScale = -1;

  constructor(
    private readonly sprite: Phaser.Physics.Arcade.Sprite,
    private placeholderKey: string,
    private placeholderScale: number,
    private readonly hitbox: HitboxSpec,
  ) {
    sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, (anim: Phaser.Animations.Animation) => {
      if (anim.key === this.oneShotKey) this.oneShotKey = null;
    });
  }

  hasArt(): boolean {
    return this.art;
  }

  setSource(prefix: string, placeholderKey: string): void {
    if (prefix === this.prefix && placeholderKey === this.placeholderKey) return;
    this.prefix = prefix;
    this.placeholderKey = placeholderKey;
    this.oneShotKey = null;
    this.actions = availableActions(atlasAnimationKeys(), prefix);
    this.artScale = artScaleFor(prefix);
    this.art = baseActionOrder(this.actions, false).length > 0;
    this.sprite.anims.stop();
    if (!this.art) this.showPlaceholder();
  }

  setPlaceholderScale(scale: number): void {
    this.placeholderScale = scale;
    if (!this.art) this.sprite.setScale(scale);
    this.lastScale = -1;
    this.syncHitbox();
  }

  play(action: AnimAction, facingX: number, facingY: number): boolean {
    const resolved = this.resolve(action, facingX, facingY);
    if (!resolved) return false;
    this.oneShotKey = LOOPING_ACTIONS.has(action) ? null : resolved.key;
    this.apply(resolved);
    return true;
  }

  interruptOneShot(): void {
    this.oneShotKey = null;
  }

  update(moving: boolean, facingX: number, facingY: number, holdAction?: AnimAction): void {
    if (!this.art || this.isPlayingOneShot()) {
      this.syncHitbox();
      return;
    }
    this.oneShotKey = null;
    const held = holdAction ? this.resolve(holdAction, facingX, facingY) : null;
    const resolved = held ?? this.resolveBase(moving, facingX, facingY);
    if (resolved) this.apply(resolved);
  }

  private resolveBase(moving: boolean, facingX: number, facingY: number): ResolvedAnim | null {
    for (const action of baseActionOrder(this.actions, moving)) {
      const resolved = this.resolve(action, facingX, facingY);
      if (resolved) return resolved;
    }
    return null;
  }

  private isPlayingOneShot(): boolean {
    return this.oneShotKey !== null && this.sprite.anims.isPlaying && this.sprite.anims.getName() === this.oneShotKey;
  }

  private resolve(action: AnimAction, facingX: number, facingY: number): ResolvedAnim | null {
    return resolveAnim((key) => this.sprite.scene.anims.exists(key), this.prefix, action, facingX, facingY);
  }

  private apply({ key, flipX }: ResolvedAnim): void {
    this.sprite.setFlipX(flipX);
    const anims = this.sprite.anims;
    if (anims.getName() !== key || !anims.isPlaying || this.oneShotKey === key) anims.play(key, true);
    if (this.sprite.scaleX !== this.artScale || this.sprite.scaleY !== this.artScale) this.sprite.setScale(this.artScale);
    this.syncHitbox();
  }

  private showPlaceholder(): void {
    this.sprite.setTexture(this.placeholderKey);
    this.sprite.setScale(this.placeholderScale);
    this.syncHitbox();
  }

  private syncHitbox(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body | null;
    const frame = this.sprite.frame;
    if (!body || !frame) return;
    const frameWidth = frame.realWidth;
    const frameHeight = frame.realHeight;
    const scale = Math.abs(this.sprite.scaleX) || 1;
    if (frameWidth === this.lastFrameWidth && frameHeight === this.lastFrameHeight && scale === this.lastScale) return;
    this.lastFrameWidth = frameWidth;
    this.lastFrameHeight = frameHeight;
    this.lastScale = scale;
    const width = (this.hitbox.width * this.placeholderScale) / scale;
    const height = (this.hitbox.height * this.placeholderScale) / scale;
    const offsetY = this.hitbox.anchor === 'feet' ? frameHeight - height : (frameHeight - height) / 2;
    body.setSize(width, height, false);
    body.setOffset((frameWidth - width) / 2, offsetY);
  }
}
