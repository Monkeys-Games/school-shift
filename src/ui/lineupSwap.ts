import Phaser from 'phaser';
import { swapTiming, type LineupSlot } from '@/core/lineupSlots';
import type { HeroId } from '@/data/types';
import { playStudentAnim, type StudentFigure } from '@/ui/studentFigure';
import type { ArtEra } from '@/ui/studentThumbnail';
import { INK } from '@/ui/text';

export interface ThumbnailView {
  container: Phaser.GameObjects.Container;
  figure: StudentFigure['view'];
  label: Phaser.GameObjects.Text;
  alive: boolean;
}

export interface SwapMove {
  id: HeroId;
  view: ThumbnailView;
  from: LineupSlot;
  to: LineupSlot;
}

export function playLineupSwap(scene: Phaser.Scene, moves: readonly SwapMove[], era: ArtEra, onDone: () => void): void {
  const walking = moves.filter((move) => move.from.x !== move.to.x);
  if (walking.length === 0) return onDone();
  let left = walking.length;
  for (const move of walking) {
    const { delayMs, durationMs } = swapTiming(move.from, move.to);
    const facingX = Math.sign(move.to.x - move.from.x);
    scene.tweens.add({
      targets: move.view.container,
      x: move.to.x,
      delay: delayMs,
      duration: durationMs,
      ease: 'Sine.easeInOut',
      onStart: () => startWalking(move, era, facingX),
      onComplete: () => {
        if (move.view.figure.active && move.view.alive) playStudentAnim(move.view.figure, move.id, era, 'idle', 0);
        left -= 1;
        if (left === 0) onDone();
      },
    });
  }
}

function startWalking(move: SwapMove, era: ArtEra, facingX: number): void {
  if (!move.view.container.active) return;
  move.view.label.setColor(move.to.onBoard ? INK.giz : INK.apagado);
  if (move.view.alive) playStudentAnim(move.view.figure, move.id, era, 'walk', facingX);
}
