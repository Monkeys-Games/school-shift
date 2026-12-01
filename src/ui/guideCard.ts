import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { GuidePage } from '@/core/screenGuides';
import { chalkText, INK } from './text';

const CARD_WIDTH = 300;
const PADDING = 10;
const TITLE_GAP = 6;
const LINE_GAP = 4;
const FOOTER_GAP = 8;
const DIM_ALPHA = 0.55;
const DIM_COVER = 4;
const FADE_MS = 140;

export interface GuideCardView {
  container: Phaser.GameObjects.Container;
  dim: Phaser.GameObjects.Rectangle;
}

export function drawGuideCard(scene: Phaser.Scene, center: { x: number; y: number }, page: GuidePage, footer: string, reduceFlashes: boolean): GuideCardView {
  const inner = CARD_WIDTH - PADDING * 2;
  const left = -CARD_WIDTH / 2 + PADDING;
  const title = chalkText(scene, 0, 0, page.title, { size: 10, color: INK.dourado, align: 'center' }).setOrigin(0.5, 0);
  const texts: Phaser.GameObjects.Text[] = [title];
  let y = title.height + TITLE_GAP;
  for (const line of page.lines) {
    const text = chalkText(scene, left, y, line, { size: 7, wrap: inner });
    texts.push(text);
    y += text.height + LINE_GAP;
  }
  const foot = chalkText(scene, 0, y - LINE_GAP + FOOTER_GAP, footer, { size: 7, color: INK.apagado, align: 'center', wrap: inner }).setOrigin(0.5, 0);
  texts.push(foot);
  const height = foot.y + foot.height + PADDING * 2;
  const top = -height / 2;
  for (const text of texts) text.y += top + PADDING;

  const width = scene.scale.width * DIM_COVER;
  const dim = scene.add.rectangle(0, 0, width, width, COLORS.noite, DIM_ALPHA).setInteractive();
  const card = scene.add.rectangle(0, 0, CARD_WIDTH, height, COLORS.lousa).setStrokeStyle(3, COLORS.lousaBorda);
  const container = scene.add.container(center.x, center.y, [dim, card, ...texts]);
  if (!reduceFlashes) scene.tweens.add({ targets: container, alpha: { from: 0, to: 1 }, duration: FADE_MS });
  return { container, dim };
}
