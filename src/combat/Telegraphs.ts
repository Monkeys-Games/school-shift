import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import { areaScale, drawnRadius } from '@/core/areaFx';
import { arrowHead } from '@/core/combatFx';
import type { AreaFx, Removable } from '@/combat/AreaFx';

const GROUND_DEPTH = -2;
const LINE_DEPTH = 7;
const FILL_START_ALPHA = 0.12;
const FILL_END_ALPHA = 0.35;
const RECT_START_ALPHA = 0.1;
const STROKE_ALPHA = 0.9;
const LINE_ALPHA = 0.8;
const LINE_MIN_ALPHA = 0.3;
const SHAPE_START_ALPHA = 0.35;
const ARROW_HEAD_PIXELS = 7;
const PULSES = 2;
const SUMMON_FALLBACK_RADIUS = 10;

export class Telegraphs {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly areaFx: AreaFx,
  ) {}

  private expire(parts: Removable[], ms: number): Removable {
    const all = { destroy: () => parts.forEach((p) => p.destroy()) };
    this.scene.time.delayedCall(ms, all.destroy);
    return all;
  }

  private circleArt(x: number, y: number, r: number, ms: number, color: number): Removable | null {
    const fill = this.areaFx.timed('circleWarningFill', { x, y, radius: r, tint: color, depth: GROUND_DEPTH }, ms);
    if (!fill) return null;
    const ring = this.areaFx.loop('circleWarningRing', { x, y, radius: r, tint: color, depth: GROUND_DEPTH });
    return this.expire(ring ? [fill, ring] : [fill], ms);
  }

  private lineArt(x1: number, y1: number, x2: number, y2: number, ms: number, color: number, withHead: boolean): Removable | null {
    const line = this.areaFx.segment('lineWarning', LINE_DEPTH, color);
    if (!line) return null;
    line.setEnds(x1, y1, x2, y2);
    const parts: Removable[] = [line];
    if (withHead) {
      const head = this.areaFx.timed('arrowHead', { x: x2, y: y2, rotation: Math.atan2(y2 - y1, x2 - x1), tint: color, depth: LINE_DEPTH }, ms);
      if (head) parts.push(head);
    }
    return this.expire(parts, ms);
  }

  summon(x: number, y: number, ms: number): Removable {
    const art = this.areaFx.timed('summon', { x, y, depth: GROUND_DEPTH }, ms);
    return art ? this.expire([art], ms) : this.circle(x, y, SUMMON_FALLBACK_RADIUS, ms, COLORS.giz);
  }

  circle(x: number, y: number, r: number, ms: number, color: number = COLORS.perigo): Removable {
    const art = this.circleArt(x, y, r, ms, color);
    if (art) return art;
    const c = this.scene.add.circle(x, y, r, color, FILL_START_ALPHA).setStrokeStyle(1, color, STROKE_ALPHA).setDepth(GROUND_DEPTH);
    this.scene.tweens.add({ targets: c, fillAlpha: FILL_END_ALPHA, duration: ms, onComplete: () => c.destroy() });
    return c;
  }

  rect(x: number, y: number, w: number, h: number, ms: number, color: number = COLORS.perigo): Phaser.GameObjects.Rectangle {
    const r = this.scene.add.rectangle(x, y, w, h, color, RECT_START_ALPHA).setOrigin(0).setStrokeStyle(1, color, STROKE_ALPHA).setDepth(GROUND_DEPTH);
    this.scene.tweens.add({ targets: r, fillAlpha: FILL_END_ALPHA, duration: ms, onComplete: () => r.destroy() });
    return r;
  }

  line(x1: number, y1: number, x2: number, y2: number, ms: number, color: number = COLORS.perigo): Removable {
    const art = this.lineArt(x1, y1, x2, y2, ms, color, false);
    if (art) return art;
    const l = this.scene.add.line(0, 0, x1, y1, x2, y2, color, LINE_ALPHA).setOrigin(0).setLineWidth(1).setDepth(LINE_DEPTH);
    this.pulse(l, ms);
    return l;
  }

  cone(x: number, y: number, dir: Phaser.Math.Vector2, reach: number, halfAngleRad: number, ms: number, color: number = COLORS.perigo): Removable {
    const angle = Math.atan2(dir.y, dir.x);
    const art = this.areaFx.timed('coneWarning', { x, y, scale: areaScale(reach, drawnRadius('coneWarning')), rotation: angle, tint: color, halfAngleRad, depth: GROUND_DEPTH }, ms);
    if (art) return this.expire([art], ms);
    const g = this.scene.add.graphics().setDepth(GROUND_DEPTH).setAlpha(SHAPE_START_ALPHA);
    g.fillStyle(color, FILL_END_ALPHA).slice(x, y, reach, angle - halfAngleRad, angle + halfAngleRad).fillPath();
    g.lineStyle(1, color, STROKE_ALPHA).slice(x, y, reach, angle - halfAngleRad, angle + halfAngleRad).strokePath();
    this.scene.tweens.add({ targets: g, alpha: 1, duration: ms, onComplete: () => g.destroy() });
    return g;
  }

  arrow(x1: number, y1: number, x2: number, y2: number, ms: number, color: number = COLORS.perigo): Removable {
    const art = this.lineArt(x1, y1, x2, y2, ms, color, true);
    if (art) return art;
    const [tip, left, right] = arrowHead(x1, y1, x2, y2, ARROW_HEAD_PIXELS);
    const g = this.scene.add.graphics().setDepth(LINE_DEPTH);
    g.lineStyle(1, color, LINE_ALPHA).lineBetween(x1, y1, x2, y2);
    g.fillStyle(color, LINE_ALPHA).fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
    this.pulse(g, ms);
    return g;
  }

  private pulse(target: Phaser.GameObjects.Line | Phaser.GameObjects.Graphics, ms: number): void {
    this.scene.tweens.add({ targets: target, alpha: LINE_MIN_ALPHA, duration: ms / (PULSES * 2), yoyo: true, repeat: PULSES - 1 });
    this.scene.time.delayedCall(ms, () => target.active && target.destroy());
  }
}
