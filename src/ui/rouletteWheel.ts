import Phaser from 'phaser';
import { COLORS, TAG_INFO } from '@/config/constants';
import { isBulbLit } from '@/core/rouletteLights';
import type { WheelResult } from '@/systems/RouletteSystem';

const CARD_ATLAS = 'atlas:cartas_buff';
const RIM_WIDTH = 9;
const RIM_WOOD = 0x5c3a21;
const RIM_DARK = 0x2b1d14;
const RIM_GOLD = 0xc98b3a;
const SHADOW_ALPHA = 0.45;
const SHADOW_OFFSET = 3;
const SLICE_SHADE = 22;
const SEPARATOR_ALPHA = 0.7;
const ICON_RADIUS_RATIO = 0.66;
const ICON_SCALE = 0.75;
const MEDALLION_SCALE = 0.5;
const HUB_RADIUS = 15;
const HUB_FILL = 0x16241d;
const HUB_EMBLEM_SCALE = 0.6;
const BULB_COUNT = 24;
const BULB_RADIUS = 1.8;
const BULB_LIT = 0xffe08a;
const BULB_DIM = 0x7a5520;
const POINTER = { tipInset: 6, baseOutset: 17, halfWidth: 6 } as const;
const CELEBRATE_BLINKS = 3;
const CELEBRATE_BLINK_MS = 140;

export class RouletteWheel {
  readonly rotor: Phaser.GameObjects.Container;
  private readonly bulbs: Phaser.GameObjects.Arc[] = [];
  private readonly bulbLayer: Phaser.GameObjects.Container;
  private lightStep = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
    result: WheelResult,
    private readonly cx: number,
    private readonly cy: number,
    private readonly radius: number,
  ) {
    layer.add(this.drawRim());
    this.rotor = scene.add.container(cx, cy, this.rotorParts(result));
    layer.add(this.rotor);
    layer.add(this.hubParts());
    this.bulbLayer = scene.add.container(cx, cy, this.makeBulbs());
    layer.add(this.bulbLayer);
    layer.add(this.drawPointers(result));
    this.paintBulbs();
  }

  setAngle(degrees: number): void {
    this.rotor.setAngle(degrees);
  }

  advanceLights(): void {
    this.lightStep += 1;
    this.paintBulbs();
  }

  celebrate(calm: boolean): void {
    for (const bulb of this.bulbs) bulb.setFillStyle(BULB_LIT);
    if (calm) return;
    this.scene.tweens.add({ targets: this.bulbLayer, alpha: 0.2, duration: CELEBRATE_BLINK_MS, yoyo: true, repeat: CELEBRATE_BLINKS - 1 });
  }

  private paintBulbs(): void {
    this.bulbs.forEach((bulb, i) => bulb.setFillStyle(isBulbLit(i, this.lightStep) ? BULB_LIT : BULB_DIM));
  }

  private drawRim(): Phaser.GameObjects.Graphics {
    const outer = this.radius + RIM_WIDTH;
    return this.scene.add
      .graphics()
      .fillStyle(0x000000, SHADOW_ALPHA)
      .fillCircle(this.cx + SHADOW_OFFSET, this.cy + SHADOW_OFFSET, outer)
      .fillStyle(RIM_WOOD, 1)
      .fillCircle(this.cx, this.cy, outer)
      .lineStyle(2, RIM_DARK, 1)
      .strokeCircle(this.cx, this.cy, outer)
      .lineStyle(2, RIM_GOLD, 1)
      .strokeCircle(this.cx, this.cy, this.radius + 1);
  }

  private rotorParts(result: WheelResult): Phaser.GameObjects.GameObject[] {
    const sliceDeg = 360 / result.fatias.length;
    const slices = this.scene.add.graphics();
    const icons: Phaser.GameObjects.GameObject[] = [];
    result.fatias.forEach((tag, i) => {
      const start = Phaser.Math.DegToRad(-90 + i * sliceDeg);
      const end = Phaser.Math.DegToRad(-90 + (i + 1) * sliceDeg);
      const base = Phaser.Display.Color.ValueToColor(TAG_INFO[tag].cor);
      const fill = i % 2 === 0 ? base.color : base.clone().darken(SLICE_SHADE).color;
      slices.fillStyle(fill, 1).slice(0, 0, this.radius, start, end, false).fillPath();
      slices.lineStyle(1, COLORS.giz, SEPARATOR_ALPHA).slice(0, 0, this.radius, start, end, false).strokePath();
      const medallion = `medalha_${tag}`;
      const icon = this.hasFrame(medallion) ? medallion : `tag_${tag}`;
      if (!this.hasFrame(icon)) return;
      const middle = (start + end) / 2;
      const distance = this.radius * ICON_RADIUS_RATIO;
      icons.push(
        this.scene.add
          .image(Math.cos(middle) * distance, Math.sin(middle) * distance, CARD_ATLAS, icon)
          .setScale(icon === medallion ? MEDALLION_SCALE : ICON_SCALE)
          .setRotation(middle + Math.PI / 2),
      );
    });
    return [slices, ...icons];
  }

  private hubParts(): Phaser.GameObjects.GameObject[] {
    const hub = this.scene.add.graphics().fillStyle(HUB_FILL, 1).fillCircle(this.cx, this.cy, HUB_RADIUS).lineStyle(2, COLORS.dourado, 1).strokeCircle(this.cx, this.cy, HUB_RADIUS);
    if (!this.hasFrame('carta_verso_emblema')) return [hub];
    return [hub, this.scene.add.image(this.cx, this.cy, CARD_ATLAS, 'carta_verso_emblema').setScale(HUB_EMBLEM_SCALE)];
  }

  private makeBulbs(): Phaser.GameObjects.Arc[] {
    const distance = this.radius + RIM_WIDTH / 2;
    for (let i = 0; i < BULB_COUNT; i++) {
      const angle = (i / BULB_COUNT) * Math.PI * 2;
      this.bulbs.push(this.scene.add.circle(Math.cos(angle) * distance, Math.sin(angle) * distance, BULB_RADIUS, BULB_DIM));
    }
    return this.bulbs;
  }

  private drawPointers(result: WheelResult): Phaser.GameObjects.Graphics {
    const pointers = this.scene.add.graphics();
    const total = result.ponteiros.length;
    result.ponteiros.forEach((pointer, k) => {
      const angle = Phaser.Math.DegToRad(-90 + (k * 360) / total);
      const along = new Phaser.Math.Vector2(Math.cos(angle), Math.sin(angle));
      const across = new Phaser.Math.Vector2(-along.y, along.x).scale(POINTER.halfWidth);
      const tip = along.clone().scale(this.radius - POINTER.tipInset);
      const base = along.clone().scale(this.radius + POINTER.baseOutset);
      const points = [tip, base.clone().add(across), base.clone().subtract(across)].map((p) => new Phaser.Math.Vector2(this.cx + p.x, this.cy + p.y));
      pointers.fillStyle(pointer.dono === 'vilao' ? COLORS.perigo : COLORS.dourado, 1).fillPoints(points, true);
      pointers.lineStyle(1, RIM_DARK, 1).strokePoints(points, true);
    });
    return pointers;
  }

  private hasFrame(frame: string): boolean {
    return this.scene.textures.exists(CARD_ATLAS) && this.scene.textures.get(CARD_ATLAS).has(frame);
  }
}
