import Phaser from 'phaser';
import type { AreaFx } from '@/combat/AreaFx';

const OVERLAY_DEPTH = 12;
const CHARGE_FULL_MS = 1000;

type Overlay = Phaser.GameObjects.Sprite | null;

function follow(sprite: Overlay, x: number, y: number, rotation = 0): void {
  sprite?.setPosition(x, y).setRotation(rotation);
}

export class HeroOverlays {
  private blockSprite: Overlay = null;
  private chargeSprite: Overlay = null;
  private chargeFull = false;
  private bubbleSprite: Overlay = null;
  private areaFx: AreaFx | null = null;

  use(areaFx: AreaFx): void {
    this.areaFx = areaFx;
  }

  block(active: boolean, x: number, y: number, angle: number): boolean {
    if (!this.areaFx?.has('frontShield')) return false;
    if (!active) return this.clearBlock();
    this.blockSprite ??= this.areaFx.loop('frontShield', { x, y, depth: OVERLAY_DEPTH });
    follow(this.blockSprite, x, y, angle);
    return true;
  }

  charge(startedAt: number | null, now: number, x: number, y: number): boolean {
    if (!this.areaFx?.has('chargeShot')) return false;
    if (startedAt === null) return this.clearCharge();
    const full = now - startedAt >= CHARGE_FULL_MS;
    if (full && !this.chargeFull) {
      this.chargeSprite?.destroy();
      this.chargeSprite = this.areaFx.loop('chargeShotFull', { x, y, depth: OVERLAY_DEPTH });
      this.chargeFull = true;
    }
    if (!this.chargeSprite) {
      const sprite = this.areaFx.timed('chargeShot', { x, y, depth: OVERLAY_DEPTH }, CHARGE_FULL_MS);
      this.chargeSprite = sprite instanceof Phaser.GameObjects.Sprite ? sprite : null;
    }
    follow(this.chargeSprite, x, y);
    return true;
  }

  bubble(active: boolean, x: number, y: number): boolean {
    if (!this.areaFx?.has('shieldBubble')) return false;
    if (!active) return this.clearBubble();
    this.bubbleSprite ??= this.areaFx.loop('shieldBubble', { x, y, depth: OVERLAY_DEPTH });
    follow(this.bubbleSprite, x, y);
    return true;
  }

  destroy(): void {
    this.clearBlock();
    this.clearCharge();
    this.clearBubble();
  }

  private clearBlock(): true {
    this.blockSprite?.destroy();
    this.blockSprite = null;
    return true;
  }

  private clearCharge(): true {
    this.chargeSprite?.destroy();
    this.chargeSprite = null;
    this.chargeFull = false;
    return true;
  }

  private clearBubble(): true {
    this.bubbleSprite?.destroy();
    this.bubbleSprite = null;
    return true;
  }
}
