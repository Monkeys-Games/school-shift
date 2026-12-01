import Phaser from 'phaser';
import type { Raridade, Tag } from '@/config/constants';
import { CARD_DEAL_MS, CARD_FLIP_HALF_MS } from '@/core/cardReveal';
import { chalkText, INK } from '@/ui/text';

const CARD_ATLAS = 'atlas:cartas_buff';
const PAINTED_SUFFIX = '_arte';
const FRAME_CORNER = 6;
const FALLBACK_FILL = { player: 0x16241d, villain: 0x3a1414, back: 0x1e3a2c } as const;
const PIXEL_INSET = 7;
const PAINTED_INSET = 12;
const NAME_BAND = 24;
const ART_BACKDROP = 0x0b120e;
const ART_EDGE = 0x2b1d14;
const PLACEHOLDER_ICON_SCALE = 2;
const ICON_INSET = 3;
const MEDALLION_SCALE = 0.5;
const DETAILS_FILL = 0x0b120e;
const DETAILS_ALPHA = 0.88;
const DETAILS_PAD = 5;
const DETAILS_GAP = 4;
const DEAL_RISE = 24;
const FOCUS_MS = 90;
const FLY_MS = 380;
const FLY_END_SCALE = 0.15;
const FLASH_ALPHA = 0.55;
const FLASH_MS = 280;

export type CardFrame = Raridade | 'vilao';

export interface BuffCardContent {
  title: string;
  subtitle: string;
  body: string;
  frame: CardFrame;
  tag?: Tag;
  illustrations: readonly string[];
  glowColor: number;
}

interface ArtBox {
  top: number;
  width: number;
  height: number;
}

export class BuffCard {
  private readonly root: Phaser.GameObjects.Container;
  private readonly back: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  private readonly details: Phaser.GameObjects.Container;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private readonly restY: number;

  constructor(
    private readonly scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
    x: number,
    y: number,
    private readonly width: number,
    private readonly height: number,
    content: BuffCardContent,
    private readonly baseScale: number,
    onPointerFocus: (focused: boolean) => void,
  ) {
    this.restY = y + height / 2;
    this.root = scene.add.container(x + (width * baseScale) / 2, this.restY).setScale(baseScale);
    this.back = scene.add.container(0, 0, this.backParts());
    const painted = this.hasFrame(`carta_${content.frame}${PAINTED_SUFFIX}`);
    const box = this.artBox(painted ? PAINTED_INSET : PIXEL_INSET);
    this.details = this.detailsOverlay(content, box);
    this.flash = scene.add.rectangle(0, 0, width, height, content.glowColor).setAlpha(0);
    this.front = scene.add.container(0, 0, [...this.frontParts(content, painted, box), this.details, this.flash]).setVisible(false);
    this.root.add([this.back, this.front]);
    this.root.setSize(width, height).setInteractive();
    this.root.on(Phaser.Input.Events.POINTER_OVER, () => onPointerFocus(true));
    this.root.on(Phaser.Input.Events.POINTER_OUT, () => onPointerFocus(false));
    layer.add(this.root);
  }

  setFocused(focused: boolean): void {
    const shown = focused && this.front.visible;
    this.details.setVisible(shown);
    if (shown) this.root.parentContainer?.bringToTop(this.root);
    const scale = shown ? Math.max(1, this.baseScale) : this.baseScale;
    this.scene.tweens.add({ targets: this.root, scale, duration: FOCUS_MS, ease: 'Quad.easeOut' });
  }

  flyTo(x: number, y: number, delayMs: number): void {
    this.details.setVisible(false);
    this.scene.tweens.killTweensOf(this.root);
    this.scene.tweens.add({ targets: this.root, x, y, scale: this.baseScale * FLY_END_SCALE, alpha: 0, delay: delayMs, duration: FLY_MS, ease: 'Quad.easeIn' });
  }

  deal(delayMs: number): void {
    this.root.setAlpha(0).setY(this.restY + DEAL_RISE);
    this.scene.tweens.add({ targets: this.root, alpha: 1, y: this.restY, delay: delayMs, duration: CARD_DEAL_MS, ease: 'Back.easeOut' });
  }

  flip(delayMs: number, calm: boolean, onShown: () => void): void {
    this.scene.tweens.add({
      targets: this.root,
      scaleX: 0,
      delay: delayMs,
      duration: CARD_FLIP_HALF_MS,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.showFront();
        this.scene.tweens.add({ targets: this.root, scaleX: this.baseScale, duration: CARD_FLIP_HALF_MS, ease: 'Quad.easeOut' });
        if (!calm) this.flashGlow();
        onShown();
      },
    });
  }

  revealNow(): void {
    this.scene.tweens.killTweensOf(this.root);
    this.root.setAlpha(1).setY(this.restY).setScale(this.baseScale);
    this.showFront();
  }

  private showFront(): void {
    this.back.setVisible(false);
    this.front.setVisible(true);
  }

  private flashGlow(): void {
    this.flash.setAlpha(FLASH_ALPHA);
    this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: FLASH_MS, ease: 'Quad.easeOut' });
  }

  private artBox(inset: number): ArtBox {
    return { top: -this.height / 2 + inset, width: this.width - inset * 2, height: this.height - inset * 2 - NAME_BAND };
  }

  private backParts(): Phaser.GameObjects.GameObject[] {
    if (this.hasFrame(`carta_verso${PAINTED_SUFFIX}`)) return [this.cardImage(`carta_verso${PAINTED_SUFFIX}`)];
    const parts = [this.panel('carta_verso', FALLBACK_FILL.back)];
    if (this.hasFrame('carta_verso_emblema')) parts.push(this.scene.add.image(0, 0, CARD_ATLAS, 'carta_verso_emblema'));
    return parts;
  }

  private frontParts(content: BuffCardContent, painted: boolean, box: ArtBox): Phaser.GameObjects.GameObject[] {
    const villain = content.frame === 'vilao';
    const frame = `carta_${content.frame}`;
    const background = painted ? this.cardImage(`${frame}${PAINTED_SUFFIX}`) : this.panel(frame, villain ? FALLBACK_FILL.villain : FALLBACK_FILL.player);
    const nameY = box.top + box.height + NAME_BAND / 2;
    const name = chalkText(this.scene, 0, nameY, content.title, { size: 8, wrap: box.width, align: 'center', color: villain ? INK.perigo : INK.giz }).setOrigin(0.5);
    return [background, ...this.artParts(content, box), name];
  }

  private artParts(content: BuffCardContent, box: ArtBox): Phaser.GameObjects.GameObject[] {
    const centerY = box.top + box.height / 2;
    const parts: Phaser.GameObjects.GameObject[] = [this.scene.add.rectangle(0, centerY, box.width + 2, box.height + 2, ART_EDGE)];
    const illustration = content.illustrations.find((name) => this.hasFrame(name));
    const icon = this.tagIcon(content.tag);
    if (illustration) {
      parts.push(this.scene.add.image(0, centerY, CARD_ATLAS, illustration).setDisplaySize(box.width, box.height));
      if (icon) parts.push(this.scene.add.image(box.width / 2 - ICON_INSET, box.top + ICON_INSET, CARD_ATLAS, icon.frame).setOrigin(1, 0).setScale(icon.scale));
      return parts;
    }
    parts.push(this.scene.add.rectangle(0, centerY, box.width, box.height, ART_BACKDROP));
    if (icon) parts.push(this.scene.add.image(0, centerY, CARD_ATLAS, icon.frame).setScale(icon.scale * PLACEHOLDER_ICON_SCALE));
    return parts;
  }

  private tagIcon(tag: Tag | undefined): { frame: string; scale: number } | undefined {
    if (!tag) return undefined;
    if (this.hasFrame(`medalha_${tag}`)) return { frame: `medalha_${tag}`, scale: MEDALLION_SCALE };
    if (this.hasFrame(`tag_${tag}`)) return { frame: `tag_${tag}`, scale: 1 };
    return undefined;
  }

  private detailsOverlay(content: BuffCardContent, box: ArtBox): Phaser.GameObjects.Container {
    const textWidth = box.width - DETAILS_PAD * 2;
    const backdrop = this.scene.add.rectangle(0, box.top + box.height / 2, box.width, box.height, DETAILS_FILL).setAlpha(DETAILS_ALPHA);
    const subtitle = chalkText(this.scene, 0, box.top + DETAILS_PAD, content.subtitle, { size: 7, wrap: textWidth, align: 'center', color: INK.apagado }).setOrigin(0.5, 0);
    const body = chalkText(this.scene, 0, subtitle.y + subtitle.height + DETAILS_GAP, content.body, { size: 7, wrap: textWidth, align: 'center' }).setOrigin(0.5, 0);
    return this.scene.add.container(0, 0, [backdrop, subtitle, body]).setVisible(false);
  }

  private cardImage(frame: string): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, CARD_ATLAS, frame).setDisplaySize(this.width, this.height);
  }

  private panel(frame: string, fallbackFill: number): Phaser.GameObjects.GameObject {
    if (!this.hasFrame(frame)) return this.scene.add.rectangle(0, 0, this.width, this.height, fallbackFill);
    return this.scene.add.nineslice(0, 0, CARD_ATLAS, frame, this.width, this.height, FRAME_CORNER, FRAME_CORNER, FRAME_CORNER, FRAME_CORNER);
  }

  private hasFrame(frame: string): boolean {
    return this.scene.textures.exists(CARD_ATLAS) && this.scene.textures.get(CARD_ATLAS).has(frame);
  }
}
