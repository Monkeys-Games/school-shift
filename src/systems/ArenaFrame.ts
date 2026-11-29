import Phaser from 'phaser';
import type { Era } from '@/config/constants';
import { FRAME_BORDER, type ArenaBox } from '@/core/hudLayout';

const HUD_ATLAS = 'atlas:hud';
const FRAME_DEPTH = 900;
const FRAME_CORNER = 10;

export class ArenaFrame {
  private readonly frame: Phaser.GameObjects.NineSlice;
  private era: Era | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arena: ArenaBox,
  ) {
    this.frame = scene.add
      .nineslice(arena.left - FRAME_BORDER, arena.top - FRAME_BORDER, HUD_ATLAS, 'hud_frame_passado', arena.right - arena.left + FRAME_BORDER * 2, arena.bottom - arena.top + FRAME_BORDER * 2, FRAME_CORNER, FRAME_CORNER, FRAME_CORNER, FRAME_CORNER)
      .setOrigin(0, 0)
      .setDepth(FRAME_DEPTH);
  }

  static available(scene: Phaser.Scene): boolean {
    return scene.textures.exists(HUD_ATLAS);
  }

  update(era: Era): void {
    if (era !== this.era) {
      this.era = era;
      this.frame.setFrame(`hud_frame_${era === 'FUTURO' ? 'futuro' : 'passado'}`);
    }
    const view = this.scene.cameras.main.worldView;
    const a = this.arena;
    const covered = view.x >= a.left && view.right <= a.right && view.y >= a.top && view.bottom <= a.bottom;
    this.frame.setVisible(!covered);
  }
}
