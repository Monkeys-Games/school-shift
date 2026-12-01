import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import {
  balloonOutline,
  MORAL_BALLOON_ANIM,
  MORAL_BALLOON_HEIGHT,
  MORAL_BALLOON_SCRIBBLE_STEPS,
  MORAL_BALLOON_TAIL,
  MORAL_BALLOON_TIMING,
  MORAL_BALLOON_TITLE,
  MORAL_BALLOON_WIDTH,
  moralBalloonArtScale,
  moralBalloonTimeline,
  moralQuote,
  partialPath,
  scribbleFraction,
} from '@/core/moralBalloon';
import { LINES } from '@/data/content';
import { writeInChalk } from './chalkWriter';
import { chalkText, INK } from './text';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';

const BOARD_COLOR = 0x16241d;
const BOARD_ALPHA = 0.92;
const TEXT_SIZE = 7;
const TEXT_PADDING_X = 10;
const CLASS_REACTION = fillTemplate(tr('Turma: "{fala}"'), { fala: LINES.acao.reacaoMoral });
const CLASS_REACTION_GAP = 6;
const POP_START_SCALE = 0.6;
const POP_MS = 200;
const EMPTY_TEXTURE = '__DEFAULT';

export function showMoralBalloon(scene: Phaser.Scene, x: number, y: number, nome: string, depth: number): Phaser.GameObjects.Container {
  const balloon = scene.add.container(x, y).setDepth(depth);
  if (!addSheetArt(scene, balloon)) scribbleFallback(scene, balloon);
  balloon.setScale(POP_START_SCALE).setAlpha(0);
  scene.tweens.add({ targets: balloon, scale: 1, alpha: 1, duration: POP_MS, ease: 'Back.easeOut' });

  const content = `${MORAL_BALLOON_TITLE}\n${moralQuote(nome)}`;
  later(scene, balloon, MORAL_BALLOON_TIMING.scribbleMs, () => {
    const writing = writeInChalk(scene, 0, 0, content, { size: TEXT_SIZE, wrap: MORAL_BALLOON_WIDTH - TEXT_PADDING_X, align: 'center', color: INK.dourado });
    balloon.add(writing.text.setOrigin(0.5));
    const timeline = moralBalloonTimeline(writing.durationMs);
    later(scene, balloon, writing.durationMs, () => balloon.add(classReaction(scene)));
    later(scene, balloon, timeline.fadeAtMs - timeline.writeAtMs, () => {
      scene.tweens.add({ targets: balloon, alpha: 0, duration: MORAL_BALLOON_TIMING.fadeMs, onComplete: () => balloon.destroy() });
    });
  });
  return balloon;
}

function addSheetArt(scene: Phaser.Scene, balloon: Phaser.GameObjects.Container): boolean {
  const anim = scene.anims.get(MORAL_BALLOON_ANIM);
  const first = anim?.frames[0]?.frame;
  if (!anim || !first) return false;
  const art = scene.add.sprite(0, 0, EMPTY_TEXTURE).setScale(moralBalloonArtScale(first.width));
  art.play(MORAL_BALLOON_ANIM);
  balloon.add(art);
  return true;
}

function scribbleFallback(scene: Phaser.Scene, balloon: Phaser.GameObjects.Container): void {
  const board = scene.add.rectangle(0, 0, MORAL_BALLOON_WIDTH, MORAL_BALLOON_HEIGHT, BOARD_COLOR, BOARD_ALPHA);
  const chalk = scene.add.graphics();
  balloon.add([board, chalk]);
  const outline = balloonOutline();
  const stepMs = MORAL_BALLOON_TIMING.scribbleMs / MORAL_BALLOON_SCRIBBLE_STEPS;
  for (let step = 1; step <= MORAL_BALLOON_SCRIBBLE_STEPS; step++) {
    later(scene, balloon, stepMs * step, () => drawChalkLine(chalk, partialPath(outline, scribbleFraction(step))));
  }
}

function drawChalkLine(g: Phaser.GameObjects.Graphics, points: readonly { x: number; y: number }[]): void {
  g.clear().lineStyle(1, COLORS.giz, 1);
  g.strokePoints(points as Phaser.Types.Math.Vector2Like[], false);
}

function classReaction(scene: Phaser.Scene): Phaser.GameObjects.Text {
  const y = MORAL_BALLOON_HEIGHT / 2 + MORAL_BALLOON_TAIL.height + CLASS_REACTION_GAP;
  return chalkText(scene, 0, y, CLASS_REACTION, { size: TEXT_SIZE, color: INK.apagado, align: 'center' }).setOrigin(0.5);
}

function later(scene: Phaser.Scene, owner: Phaser.GameObjects.Container, delayMs: number, run: () => void): void {
  scene.time.delayedCall(delayMs, () => {
    if (owner.active) run();
  });
}
