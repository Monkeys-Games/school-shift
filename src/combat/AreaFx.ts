import Phaser from 'phaser';
import type { Era } from '@/config/constants';
import { AREA_FX, areaFxKey, areaScale, drawnRadius, outroStartMs, segmentLength, zoneKeys, type AreaFxId } from '@/core/areaFx';

export interface AreaFxOptions {
  era(): Era;
}

export interface FxPlacement {
  x: number;
  y: number;
  radius?: number;
  scale?: number;
  rotation?: number;
  tint?: number;
  halfAngleRad?: number;
  depth: number;
}

export interface Removable {
  destroy(): void;
}

interface Tiled extends Removable {
  strip: Phaser.GameObjects.TileSprite;
}

export interface Segment extends Removable {
  setEnds(x1: number, y1: number, x2: number, y2: number): void;
  setVisible(visible: boolean): void;
}

const EMPTY_TEXTURE = '__DEFAULT';

export class AreaFx {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: AreaFxOptions,
  ) {}

  key(id: AreaFxId, halfAngleRad?: number): string {
    return areaFxKey(id, this.options.era(), halfAngleRad);
  }

  has(id: AreaFxId, halfAngleRad?: number): boolean {
    return this.scene.anims.exists(this.key(id, halfAngleRad));
  }

  burst(id: AreaFxId, at: FxPlacement): boolean {
    const sprite = this.place(id, at);
    if (!sprite) return false;
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
    sprite.play(this.key(id, at.halfAngleRad));
    return true;
  }

  loop(id: AreaFxId, at: FxPlacement): Phaser.GameObjects.Sprite | null {
    const sprite = this.place(id, at);
    sprite?.play({ key: this.key(id, at.halfAngleRad), repeat: -1 });
    return sprite;
  }

  timed(id: AreaFxId, at: FxPlacement, durationMs: number): Removable | null {
    const sprite = this.place(id, at);
    if (!sprite) return null;
    sprite.play({ key: this.key(id, at.halfAngleRad), duration: durationMs, repeat: 0 });
    return sprite;
  }

  zone(id: AreaFxId, at: FxPlacement, durationMs: number): Removable | null {
    if (AREA_FX[id].loops) return this.loop(id, at);
    const keys = zoneKeys(id, this.options.era());
    const intro = this.scene.anims.get(keys.intro);
    if (!intro || !this.scene.anims.exists(keys.idle)) return null;
    const sprite = this.place(id, at);
    if (!sprite) return null;
    sprite.play(keys.intro).chain({ key: keys.idle, repeat: -1 });
    const outroAt = outroStartMs(durationMs, intro.duration, intro.duration);
    const timer = this.scene.time.delayedCall(outroAt, () => sprite.active && sprite.playReverse(keys.intro));
    return {
      destroy: () => {
        timer.remove();
        sprite.destroy();
      },
    };
  }

  tiled(id: AreaFxId, depth: number, tint?: number): Tiled | null {
    const animation = this.scene.anims.get(this.key(id));
    if (!animation) return null;
    const frames = animation.frames.map((f) => f.textureFrame);
    const strip = this.scene.add.tileSprite(0, 0, 1, animation.frames[0].frame.height, animation.frames[0].textureKey, frames[0]).setDepth(depth);
    if (tint !== undefined) strip.setTint(tint);
    let index = 0;
    const ticker = this.scene.time.addEvent({
      delay: Math.max(1, animation.duration / Math.max(1, frames.length)),
      loop: true,
      callback: () => {
        if (!strip.active) return;
        index = (index + 1) % frames.length;
        strip.setFrame(frames[index]);
      },
    });
    return {
      strip,
      destroy: () => {
        ticker.remove();
        strip.destroy();
      },
    };
  }

  rect(id: AreaFxId, area: { x: number; y: number; width: number; height: number }, depth: number, tint?: number): Removable | null {
    const tiled = this.tiled(id, depth, tint);
    if (!tiled) return null;
    tiled.strip.setOrigin(0).setPosition(area.x, area.y).setSize(area.width, area.height);
    return tiled;
  }

  segment(id: AreaFxId, depth: number, tint?: number): Segment | null {
    const tiled = this.tiled(id, depth, tint);
    if (!tiled) return null;
    const { strip } = tiled;
    strip.setOrigin(0, 0.5);
    return {
      setEnds: (x1, y1, x2, y2) => {
        strip.setPosition(x1, y1).setRotation(Math.atan2(y2 - y1, x2 - x1));
        strip.width = Math.max(1, segmentLength(x1, y1, x2, y2));
      },
      setVisible: (visible) => strip.setVisible(visible),
      destroy: tiled.destroy,
    };
  }

  private place(id: AreaFxId, at: FxPlacement): Phaser.GameObjects.Sprite | null {
    if (!this.has(id, at.halfAngleRad)) return null;
    const scale = at.scale ?? (at.radius !== undefined ? areaScale(at.radius, drawnRadius(id)) : 1);
    const sprite = this.scene.add.sprite(at.x, at.y, EMPTY_TEXTURE).setDepth(at.depth).setScale(scale).setRotation(at.rotation ?? 0);
    if (at.tint !== undefined) sprite.setTint(at.tint);
    return sprite;
  }
}
