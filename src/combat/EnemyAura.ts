import Phaser from 'phaser';
import { TAG_INFO, type Tag, type TagShape } from '@/config/constants';
import {
  AURA_MARKER_GAP_ABOVE_HEAD,
  AURA_MARKER_HALF_SIZE,
  AURA_OUTLINE_ALPHA,
  AURA_OUTLINE_OFFSETS,
  AURA_RING_FLOOR_LIFT,
  auraTagAt,
  fallbackRingSize,
  markerOffsets,
  outlineDepth,
  shapePolygon,
} from '@/core/enemyAura';
import type { Enemy } from '@/entities/Enemy';

const MARKER_DEPTH = 40;

export class EnemyAura {
  private readonly outlines = new Map<Enemy, Phaser.GameObjects.Image[]>();
  private readonly canTintFill: boolean;
  private readonly marks: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.canTintFill = scene.sys.renderer.type === Phaser.WEBGL;
    this.marks = scene.add.graphics().setDepth(MARKER_DEPTH);
  }

  update(enemies: readonly Enemy[], tags: readonly Tag[], now: number): void {
    this.marks.clear();
    this.dropGone(enemies, tags.length > 0);
    const tag = auraTagAt(tags, now);
    if (!tag) return;
    const color = TAG_INFO[tag].cor;
    for (const e of enemies) {
      if (!e.active || e.def.comportamento === 'static') continue;
      if (this.canTintFill) this.syncOutline(e, color);
      else this.ringFallback(e, tags);
      this.drawMarkers(e, tags);
    }
  }

  clear(): void {
    this.marks.clear();
    for (const [e, images] of this.outlines) this.removeOutline(e, images);
    this.outlines.clear();
  }

  private dropGone(enemies: readonly Enemy[], keep: boolean): void {
    const alive = new Set(enemies);
    for (const [e, images] of this.outlines) {
      if (keep && e.active && alive.has(e)) continue;
      this.removeOutline(e, images);
      this.outlines.delete(e);
    }
  }

  private removeOutline(e: Enemy, images: readonly Phaser.GameObjects.Image[]): void {
    const gone = new Set<Phaser.GameObjects.GameObject>(images);
    for (const img of images) img.destroy();
    e.extras = e.extras.filter((o) => !gone.has(o));
  }

  private syncOutline(e: Enemy, color: number): void {
    const images = this.outlines.get(e) ?? this.createOutline(e);
    const depth = outlineDepth(e.depth);
    images.forEach((img, i) => {
      const offset = AURA_OUTLINE_OFFSETS[i];
      if (img.texture !== e.texture || img.frame.name !== e.frame.name) img.setTexture(e.texture.key, e.frame.name);
      img
        .setPosition(e.x + offset.x, e.y + offset.y)
        .setOrigin(e.originX, e.originY)
        .setScale(e.scaleX, e.scaleY)
        .setFlip(e.flipX, e.flipY)
        .setRotation(e.rotation)
        .setDepth(depth)
        .setVisible(e.visible)
        .setAlpha(e.alpha * AURA_OUTLINE_ALPHA)
        .setTintFill(color);
    });
  }

  private createOutline(e: Enemy): Phaser.GameObjects.Image[] {
    const images = AURA_OUTLINE_OFFSETS.map(() => this.scene.add.image(e.x, e.y, e.texture.key, e.frame.name));
    e.extras.push(...images);
    this.outlines.set(e, images);
    return images;
  }

  private ringFallback(e: Enemy, tags: readonly Tag[]): void {
    const body = e.body as Phaser.Physics.Arcade.Body;
    const floorY = body.bottom - AURA_RING_FLOOR_LIFT;
    tags.forEach((tag, i) => {
      const ring = fallbackRingSize(e.hitRadius, i);
      this.marks.lineStyle(1, TAG_INFO[tag].cor, AURA_OUTLINE_ALPHA);
      this.marks.strokeEllipse(body.center.x, floorY, ring.width, ring.height);
    });
  }

  private drawMarkers(e: Enemy, tags: readonly Tag[]): void {
    const top = e.y - e.displayHeight * e.originY - AURA_MARKER_GAP_ABOVE_HEAD;
    const offsets = markerOffsets(tags.length);
    tags.forEach((tag, i) => this.drawShape(TAG_INFO[tag].forma, e.x + offsets[i], top, TAG_INFO[tag].cor));
  }

  private drawShape(shape: TagShape, x: number, y: number, color: number): void {
    const g = this.marks;
    const half = AURA_MARKER_HALF_SIZE;
    const polygon = shapePolygon(shape, x, y, half);
    if (polygon) {
      g.fillStyle(color, 1).fillPoints(polygon, true);
      return;
    }
    if (shape === 'circulo') {
      g.fillStyle(color, 1).fillCircle(x, y, half);
      return;
    }
    g.lineStyle(1, color, 1).lineBetween(x - half, y - half, x + half, y + half).lineBetween(x - half, y + half, x + half, y - half);
  }
}
